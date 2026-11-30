import { ImageResponse } from 'next/og';

export const alt = 'sparkyyy — Stop Blanking Out When the Mic Turns On';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #fafaf8 0%, #f5f4f2 55%, #deecf5 100%)',
          color: '#111111',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 999,
              background: '#f59e0b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              fontWeight: 800,
              color: '#ffffff',
            }}
          >
            ☀
          </div>
          <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.04em' }}>
            sparkyyy
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 940 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: '-0.04em',
            }}
          >
            Stop blanking out when the mic turns on.
          </div>
          <div style={{ fontSize: 28, color: '#4b5563', lineHeight: 1.35 }}>
            Calm live cues, 6-pillar confidence reports, vocabulary upgrades, and personalized
            speaking drills.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            fontSize: 22,
            color: '#2563eb',
            fontWeight: 600,
          }}
        >
          <span>On-device eye contact</span>
          <span>•</span>
          <span>Live follow-up defense</span>
          <span>•</span>
          <span>₹249/month</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
