-- Isolated Relay capability API. Does not read or change YEi or Scriptorium.
-- Apply in the YEi project only after reviewing. Pairing token hash is provisioned separately.
BEGIN;
CREATE SCHEMA IF NOT EXISTS relay_private;
REVOKE ALL ON SCHEMA relay_private FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS relay_private.pairings (
 token_hash text PRIMARY KEY CHECK (length(token_hash) = 64),
 workspace uuid NOT NULL,
 revoked boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS relay_private.items (
 workspace uuid NOT NULL,
 id uuid NOT NULL,
 -- Rich text and images are base64 encoded in JSON, so allow envelope expansion.
 payload jsonb NOT NULL CHECK (octet_length(payload::text) <= 48000000),
 received_by text[] NOT NULL DEFAULT '{}',
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace,id)
);
ALTER TABLE relay_private.pairings ENABLE ROW LEVEL SECURITY;
ALTER TABLE relay_private.items ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION relay_private.owner_for(p_token text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE result uuid;
BEGIN
 IF p_token IS NULL OR length(p_token) < 64 THEN RAISE EXCEPTION 'Invalid Relay pairing'; END IF;
 SELECT workspace INTO result FROM relay_private.pairings
 WHERE token_hash = encode(sha256(convert_to(p_token,'UTF8')),'hex') AND NOT revoked;
 IF result IS NULL THEN RAISE EXCEPTION 'Invalid Relay pairing'; END IF;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION relay_private.owner_for(text) FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.relay_put(p_token text,p_item jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner uuid;
BEGIN
 owner := relay_private.owner_for(p_token);
 IF jsonb_typeof(p_item) <> 'object' OR p_item->>'device' NOT IN ('Mac','iPhone','Windows')
 OR p_item->>'text' IS NULL OR p_item->>'id' IS NULL THEN RAISE EXCEPTION 'Invalid item'; END IF;
 INSERT INTO relay_private.items(workspace,id,payload)
 VALUES(owner,(p_item->>'id')::uuid,p_item - 'receivedBy' - 'uploaded')
 ON CONFLICT(workspace,id) DO NOTHING;
END $$;
CREATE OR REPLACE FUNCTION public.relay_list(p_token text) RETURNS SETOF jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner uuid;
BEGIN
 owner := relay_private.owner_for(p_token);
 RETURN QUERY SELECT payload || jsonb_build_object('uploaded',true,'receivedBy',to_jsonb(received_by))
 FROM relay_private.items WHERE workspace = owner ORDER BY created_at;
END $$;
CREATE OR REPLACE FUNCTION public.relay_ack(p_token text,p_id uuid,p_device text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner uuid;
BEGIN
 owner := relay_private.owner_for(p_token);
 IF p_device NOT IN ('Mac','iPhone','Windows') THEN RAISE EXCEPTION 'Invalid device'; END IF;
 UPDATE relay_private.items SET received_by = array_append(received_by,p_device)
 WHERE workspace = owner AND id = p_id AND NOT (p_device = ANY(received_by));
END $$;
REVOKE ALL ON FUNCTION public.relay_put(text,jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.relay_list(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.relay_ack(text,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.relay_put(text,jsonb) TO anon,authenticated;
-- Install relay-sync.sql for client downloads. The legacy full-history RPC stays private.
REVOKE EXECUTE ON FUNCTION public.relay_list(text) FROM anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relay_ack(text,uuid,text) TO anon,authenticated;
COMMIT;
-- Relay-only global synchronization switch. Apply after relay-sync.sql.
-- Requires the generated Mac verifier to be installed before the switch can be used.
BEGIN;

CREATE TABLE IF NOT EXISTS relay_private.sync_control (
 workspace uuid PRIMARY KEY,
 enabled boolean NOT NULL DEFAULT true
);
ALTER TABLE relay_private.sync_control ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE relay_private.sync_control FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION relay_private.sync_is_enabled(p_workspace uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT coalesce((SELECT enabled FROM relay_private.sync_control WHERE workspace = p_workspace), true)
$$;
REVOKE ALL ON FUNCTION relay_private.sync_is_enabled(uuid) FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS relay_private.mac_control (
 singleton boolean PRIMARY KEY CHECK (singleton),
 key_hash bytea NOT NULL
);
ALTER TABLE relay_private.mac_control ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE relay_private.mac_control FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.relay_set_sync_enabled(p_token text, p_enabled boolean) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner uuid; result boolean;
BEGIN
 IF NOT EXISTS (
  SELECT 1 FROM relay_private.mac_control
  WHERE key_hash = sha256(convert_to(coalesce(
   current_setting('request.headers', true)::jsonb ->> 'x-relay-control', ''), 'UTF8'))
 ) THEN RAISE SQLSTATE 'PT403' USING MESSAGE = 'Mac control credential required'; END IF;
 owner := relay_private.owner_for(p_token);
 IF p_enabled IS NULL THEN RAISE EXCEPTION 'Sync state is required'; END IF;
 INSERT INTO relay_private.sync_control(workspace, enabled)
 VALUES(owner, p_enabled)
 ON CONFLICT(workspace) DO UPDATE SET enabled = EXCLUDED.enabled
 WHERE relay_private.sync_control.enabled IS DISTINCT FROM EXCLUDED.enabled
 RETURNING enabled INTO result;
 IF NOT FOUND THEN
  SELECT enabled INTO result FROM relay_private.sync_control WHERE workspace = owner;
 END IF;
 RETURN result;
END $$;

CREATE OR REPLACE FUNCTION public.relay_manifest(
 p_token text, p_after uuid DEFAULT NULL, p_known_revision text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
 owner uuid := relay_private.owner_for(p_token);
 revision text;
 result jsonb;
BEGIN
 IF NOT relay_private.sync_is_enabled(owner) THEN
  RAISE SQLSTATE 'PT423' USING MESSAGE = 'Relay sync is off';
 END IF;

 SELECT md5(owner::text || coalesce(string_agg(id::text || received_by::text, ',' ORDER BY id), ''))
 INTO revision FROM relay_private.items WHERE workspace = owner;

 IF p_after IS NULL AND p_known_revision = revision THEN
  RETURN jsonb_build_object('revision', revision, 'enabled', true, 'items', '[]'::jsonb, 'next', NULL);
 END IF;

 WITH page AS (
  SELECT id, received_by FROM relay_private.items
  WHERE workspace = owner AND (p_after IS NULL OR id > p_after)
  ORDER BY id LIMIT 101
 ), numbered AS (
  SELECT id, received_by, row_number() OVER (ORDER BY id) AS position FROM page
 )
 SELECT jsonb_build_object(
  'revision', revision,
  'enabled', true,
  'items', coalesce(jsonb_agg(jsonb_build_object('id', id, 'receivedBy', received_by) ORDER BY id)
                    FILTER (WHERE position <= 100), '[]'::jsonb),
  'next', CASE WHEN count(*) > 100 THEN (array_agg(id ORDER BY id))[100] END
 ) INTO result FROM numbered;
 RETURN result;
END $$;

CREATE OR REPLACE FUNCTION public.relay_put(p_token text, p_item jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner uuid;
BEGIN
 owner := relay_private.owner_for(p_token);
 IF NOT relay_private.sync_is_enabled(owner) THEN RAISE SQLSTATE 'PT423' USING MESSAGE = 'Relay sync is off'; END IF;
 IF jsonb_typeof(p_item) <> 'object' OR p_item->>'device' NOT IN ('Mac','iPhone','Windows')
 OR p_item->>'text' IS NULL OR p_item->>'id' IS NULL THEN RAISE EXCEPTION 'Invalid item'; END IF;
 INSERT INTO relay_private.items(workspace,id,payload)
 VALUES(owner,(p_item->>'id')::uuid,p_item - 'receivedBy' - 'uploaded')
 ON CONFLICT(workspace,id) DO NOTHING;
END $$;

CREATE OR REPLACE FUNCTION public.relay_fetch_item(p_token text, p_id uuid) RETURNS SETOF jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner uuid := relay_private.owner_for(p_token);
BEGIN
 IF NOT relay_private.sync_is_enabled(owner) THEN RAISE SQLSTATE 'PT423' USING MESSAGE = 'Relay sync is off'; END IF;
 RETURN QUERY
 SELECT payload || jsonb_build_object('uploaded', true, 'receivedBy', received_by)
 FROM relay_private.items WHERE workspace = owner AND id = p_id;
END $$;

CREATE OR REPLACE FUNCTION public.relay_ack(p_token text,p_id uuid,p_device text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner uuid;
BEGIN
 owner := relay_private.owner_for(p_token);
 IF NOT relay_private.sync_is_enabled(owner) THEN RAISE SQLSTATE 'PT423' USING MESSAGE = 'Relay sync is off'; END IF;
 IF p_device NOT IN ('Mac','iPhone','Windows') THEN RAISE EXCEPTION 'Invalid device'; END IF;
 UPDATE relay_private.items SET received_by = array_append(received_by,p_device)
 WHERE workspace = owner AND id = p_id AND NOT (p_device = ANY(received_by));
END $$;

REVOKE ALL ON FUNCTION public.relay_set_sync_enabled(text,boolean),
 public.relay_manifest(text,uuid,text), public.relay_fetch_item(text,uuid),
 public.relay_put(text,jsonb), public.relay_ack(text,uuid,text)
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relay_set_sync_enabled(text,boolean),
 public.relay_manifest(text,uuid,text), public.relay_fetch_item(text,uuid),
 public.relay_put(text,jsonb), public.relay_ack(text,uuid,text)
 TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.relay_list(text) FROM PUBLIC, anon, authenticated, service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
