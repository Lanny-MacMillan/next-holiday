import manifest from '@/app/manifest';

describe('manifest', () => {
  const m = manifest();

  it('opens the app full screen from the site root', () => {
    expect(m).toMatchObject({
      start_url: '/',
      scope: '/',
      display: 'standalone',
    });
  });

  it('uses the page background for its colours', () => {
    expect(m.background_color).toBe('#faf5ff');
    expect(m.theme_color).toBe('#faf5ff');
  });

  it('lists the 192 and 512 icons and a maskable 512', () => {
    expect(m.icons).toEqual([
      expect.objectContaining({ src: '/icon-192.png', sizes: '192x192' }),
      expect.objectContaining({ src: '/icon-512.png', sizes: '512x512' }),
      expect.objectContaining({
        src: '/icon-512.png',
        sizes: '512x512',
        purpose: 'maskable',
      }),
    ]);
  });
});
