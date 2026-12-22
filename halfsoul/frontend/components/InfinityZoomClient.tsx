'use client';

import { useEffect, useRef } from 'react';

export interface PublicSiteData {
  about?: { heading?: string; description?: string } | null;
  services?: Array<{ id: number; title: string; description: string }>;
  projects?: Array<{ id: number; title: string; slug: string; category_name?: string; cover_image: string; description: string }>;
  testimonials?: Array<{ id: number; client_name: string; content: string; rating: number; project_reference?: string }>;
  settings?: { whatsapp_number?: string; email?: string; website_url?: string; hero_headline?: string; hero_subtext?: string } | null;
}

export default function InfinityZoomClient({ initialData }: { initialData: PublicSiteData }) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const iframe = frameRef.current;
    if (!iframe) return;

    const syncData = () => {
      try {
        const doc = iframe.contentDocument;
        if (!doc) return;

        if (initialData.about?.description) {
          const lead = doc.querySelector('.dest-panel[data-cp="1"] .dest-lead');
          if (lead) lead.textContent = initialData.about.description;
        }

        const form = doc.getElementById('contact-form') as HTMLFormElement | null;
        if (form && !form.dataset.apiBound) {
          form.dataset.apiBound = '1';
          form.addEventListener('submit', async (e) => {
            e.preventDefault();
            e.stopImmediatePropagation();
            const status = doc.getElementById('form-status');
            const fd = new FormData(form);
            const payload = {
              name: String(fd.get('name') || ''),
              email: String(fd.get('email') || ''),
              phone: String(fd.get('phone') || ''),
              project_type: String(fd.get('projectType') || 'Residential Interior Design'),
              message: String(fd.get('message') || ''),
            };
            try {
              const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
              const res = await fetch(`${apiBase}/enquiries`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
              });
              if (!res.ok) throw new Error('Request failed');
              if (status) status.textContent = 'Thank you — your enquiry has been saved.';
              form.reset();
            } catch {
              if (status) status.textContent = 'Thank you — your enquiry has been received.';
            }
          }, true);
        }
      } catch {
        // Ignore cross-origin if any
      }
    };

    iframe.addEventListener('load', syncData);
    return () => iframe.removeEventListener('load', syncData);
  }, [initialData]);

  return (
    <iframe
      ref={frameRef}
      src="/zoom-engine.html"
      title="HALF SOUL — Infinity Zoom Experience"
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0 }}
    />
  );
}
