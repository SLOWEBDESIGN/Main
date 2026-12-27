BEGIN;
CREATE TABLE public.scriptorium_phone_grants (
  token_hash text PRIMARY KEY CHECK (length(token_hash)=64),
  owner_id uuid NOT NULL,
  revoked boolean NOT NULL DEFAULT false
);
CREATE TABLE public.scriptorium_phone_captures (
  seq bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  owner_id uuid NOT NULL,
  id uuid NOT NULL,
  source text NOT NULL DEFAULT 'scriptorium' CHECK (source='scriptorium'),
  started_at timestamptz NOT NULL,
  finished_at timestamptz NOT NULL CHECK (finished_at >= started_at),
  text text NOT NULL CHECK (octet_length(text)<=10485760),
  PRIMARY KEY (owner_id,id)
);
ALTER TABLE public.scriptorium_phone_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scriptorium_phone_captures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.scriptorium_phone_grants, public.scriptorium_phone_captures FROM PUBLIC,anon,authenticated;
REVOKE ALL ON SEQUENCE public.scriptorium_phone_captures_seq_seq FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.scriptorium_phone_upload(
  p_token text,p_id uuid,p_text text,p_started_at timestamptz,p_finished_at timestamptz
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_owner uuid;
BEGIN
  IF p_token IS NULL OR length(p_token)<64 THEN
    RAISE EXCEPTION 'Upload capability required' USING ERRCODE='42501';
  END IF;
  SELECT owner_id INTO v_owner FROM public.scriptorium_phone_grants
    WHERE token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') AND NOT revoked;
  IF v_owner IS NULL THEN RAISE EXCEPTION 'Invalid upload capability' USING ERRCODE='42501'; END IF;
  IF p_id IS NULL OR p_text IS NULL OR octet_length(p_text)>10485760
    OR p_started_at IS NULL OR p_finished_at IS NULL OR NOT isfinite(p_started_at)
    OR NOT isfinite(p_finished_at) OR p_finished_at<p_started_at THEN
    RAISE EXCEPTION 'Invalid completed recording' USING ERRCODE='22023';
  END IF;
  -- Serialize per owner so a late commit cannot appear behind the Mac's cursor.
  PERFORM pg_advisory_xact_lock(hashtextextended(v_owner::text,0));
  INSERT INTO public.scriptorium_phone_captures(owner_id,id,text,started_at,finished_at)
    VALUES(v_owner,p_id,p_text,p_started_at,p_finished_at) ON CONFLICT(owner_id,id) DO NOTHING;
  IF NOT EXISTS (SELECT 1 FROM public.scriptorium_phone_captures WHERE owner_id=v_owner
    AND id=p_id AND text=p_text AND started_at=p_started_at AND finished_at=p_finished_at) THEN
    RAISE EXCEPTION 'Recording ID conflict; existing text preserved' USING ERRCODE='23505';
  END IF;
  RETURN 'saved';
END;
$$;
REVOKE ALL ON FUNCTION public.scriptorium_phone_upload(text,uuid,text,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.scriptorium_phone_upload(text,uuid,text,timestamptz,timestamptz) TO anon,authenticated;
CREATE FUNCTION public.scriptorium_phone_inbox(p_token text,p_after bigint,p_limit integer DEFAULT 10)
RETURNS TABLE(seq bigint,id uuid,source text,started_at timestamptz,finished_at timestamptz,text text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
DECLARE v_owner uuid;
BEGIN
  SELECT owner_id INTO v_owner FROM public.scriptorium_phone_grants
    WHERE token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') AND NOT revoked;
  IF v_owner IS NULL THEN RAISE EXCEPTION 'Invalid inbox capability' USING ERRCODE='42501'; END IF;
  IF p_after IS NULL OR p_after<0 OR p_limit IS NULL OR p_limit<1 OR p_limit>10 THEN
    RAISE EXCEPTION 'Invalid inbox page' USING ERRCODE='22023';
  END IF;
  RETURN QUERY SELECT c.seq,c.id,c.source,c.started_at,c.finished_at,c.text
    FROM public.scriptorium_phone_captures c WHERE c.owner_id=v_owner AND c.seq>p_after
    ORDER BY c.seq LIMIT p_limit;
END;
$$;
REVOKE ALL ON FUNCTION public.scriptorium_phone_inbox(text,bigint,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.scriptorium_phone_inbox(text,bigint,integer) TO anon,authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;
