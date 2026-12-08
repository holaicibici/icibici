-- Ensure only authenticated users can execute claim_guest_booking
revoke all on function public.claim_guest_booking(text) from public;
revoke execute on function public.claim_guest_booking(text) from anon;
grant execute on function public.claim_guest_booking(text) to authenticated;
