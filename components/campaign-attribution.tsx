'use client';
import { useEffect } from 'react';
export default function CampaignAttribution() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const source = params.get('utm_source'), campaign = params.get('utm_campaign');
    if (source || campaign) { try { sessionStorage.setItem('mib_campaign', JSON.stringify({ source: source?.slice(0, 160) || 'campaign', campaign: campaign?.slice(0, 160) || '' })); } catch { /* Attribution is optional if browser storage is unavailable. */ } }
  }, []);
  return null;
}
