# Recruiting templates

Open **Message → Recruiting templates** to use the portal's shared library. Search by name, edit the reusable subject and body, or create a template. **Save to shared library** updates the portal. **Use in current draft** copies the current subject and message into the campaign and keeps its recipients, design and delivery settings. A later library edit affects future insertions.

**Setup.** Run the portal migrations. Give both services the same random secret of at least 32 characters in `CLUB_TEMPLATE_API_TOKEN`. Set `CLUB_PORTAL_URL` on the Mailbot server to the portal origin, restart both services, and open the library. Remote origins require HTTPS. Local development may use a loopback HTTP address. Access to this Mailbot instance allows editing club templates, so keep its normal loopback binding.

The shared library uses plain text with Mailbot placeholders. The draft's club design wraps that content. For recruiting fields such as `{{roundName}}` or `{{department}}`, provide a recipient column of the same name. The library connection exchanges template content only. A campaign keeps using its existing audience eligibility and delivery checks. Interview times, recruiting decisions and status changes belong in the portal.

If saving fails, the editor preserves unsaved text in this browser tab. When both products edit the same template, the second save shows a conflict. Copy your pending text, return to the list and reopen the current version before reconciling. Saving a new template again after an interrupted response uses the same creation key.
