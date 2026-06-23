
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.approve_loan(UUID) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;

-- Storage policies for the private bucket
CREATE POLICY "Auth read assets" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'gold-loan-assets');
CREATE POLICY "Auth upload assets" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'gold-loan-assets');
CREATE POLICY "Auth update assets" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'gold-loan-assets');
CREATE POLICY "Auth delete assets" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'gold-loan-assets');
