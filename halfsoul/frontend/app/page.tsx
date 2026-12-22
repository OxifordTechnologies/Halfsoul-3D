import InfinityZoomClient, { PublicSiteData } from '@/components/InfinityZoomClient';

async function getInitialData(): Promise<PublicSiteData> {
  const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
  try {
    const [aboutRes, svcRes, projRes, revRes, setRes] = await Promise.all([
      fetch(`${api}/about`, { next: { revalidate: 60 } }),
      fetch(`${api}/services`, { next: { revalidate: 60 } }),
      fetch(`${api}/projects`, { next: { revalidate: 60 } }),
      fetch(`${api}/testimonials`, { next: { revalidate: 60 } }),
      fetch(`${api}/settings`, { next: { revalidate: 60 } }),
    ]);
    return {
      about: aboutRes.ok ? (await aboutRes.json()).data : null,
      services: svcRes.ok ? (await svcRes.json()).data : [],
      projects: projRes.ok ? (await projRes.json()).data : [],
      testimonials: revRes.ok ? (await revRes.json()).data : [],
      settings: setRes.ok ? (await setRes.json()).data : null,
    };
  } catch {
    return {};
  }
}

export default async function HomePage() {
  const initialData = await getInitialData();
  return <InfinityZoomClient initialData={initialData} />;
}
