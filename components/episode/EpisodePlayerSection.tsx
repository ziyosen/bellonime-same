'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Episode, ServerInfo } from '@/types/anime';
import { Clapperboard } from 'lucide-react';
import { getServerUrl } from '@/lib/services';
import Hls from 'hls.js';

type FlatServer = ServerInfo & { quality: string };

function isHlsUrl(url: string): boolean {
  const u = url.toLowerCase();
  return u.includes('.m3u8') || u.includes('/hls?') || u.includes('/hls?u=');
}

// Pemutar video HLS (untuk film dari Zona Cinema). Pakai hls.js di Chrome/
// Android; Safari memutar HLS secara native lewat <video>.
function HlsVideoPlayer({ src, title }: { src: string; title: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let hls: Hls | null = null;
    if (Hls.isSupported()) {
      hls = new Hls({ maxBufferLength: 30 });
      hls.loadSource(src);
      hls.attachMedia(video);
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari: HLS native
      video.src = src;
    } else {
      video.src = src;
    }
    return () => {
      if (hls) hls.destroy();
    };
  }, [src]);

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      preload="metadata"
      className="absolute inset-0 z-0 h-full w-full bg-black"
      title={title}
    />
  );
}

export default function EpisodePlayerSection({ episode }: { episode: Episode }) {
  const servers = useMemo<FlatServer[]>(() => {
    const flat: FlatServer[] = [];
    (episode.server?.qualities || []).forEach((quality) => {
      quality.serverList.forEach((server) => {
        flat.push({ ...server, quality: quality.title });
      });
    });
    return flat;
  }, [episode.server]);

  const [activeServer, setActiveServer] = useState<FlatServer | null>(null);
  const [activeStreamUrl, setActiveStreamUrl] = useState(episode.defaultStreamingUrl);
  // Click-shield: klik pertama diserap tombol overlay (bukan iframe) supaya
  // tidak memicu popup/redirect iklan dari server streaming; aktif lagi
  // setiap kali URL stream berubah (ganti server/episode).
  const [shieldOn, setShieldOn] = useState(true);
  useEffect(() => { setShieldOn(true); }, [activeStreamUrl]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setActiveStreamUrl(episode.defaultStreamingUrl);
    setActiveServer(servers[0] || null);
  }, [episode.defaultStreamingUrl, episode.title, servers]);

  const handleServerChange = async (server: FlatServer) => {
    setActiveServer(server);
    if (/^https?:\/\//.test(server.serverId)) {
      setActiveStreamUrl(server.serverId);
      return;
    }
    setIsLoading(true);
    try {
      const newUrl = await getServerUrl(server.serverId);
      setActiveStreamUrl(newUrl);
    } catch (error) {
      console.error('Gagal ganti server:', error);
      alert('Gagal mengganti server. Coba server lain.');
    } finally {
      setIsLoading(false);
    }
  };

  const isHls = activeStreamUrl ? isHlsUrl(activeStreamUrl) : false;

  return (
    <div className="space-y-3">
      <section className="relative mx-auto aspect-video w-full max-w-[900px] overflow-hidden rounded-2xl bg-black shadow-glow-violet ring-1 ring-white/10">
        {isLoading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80">
            <div className="text-sm font-medium text-white">Mengganti server...</div>
          </div>
        )}
        {activeStreamUrl ? (
          isHls ? (
            // HLS (Zona Cinema): video native + hls.js, tanpa iframe & tanpa shield iklan
            <HlsVideoPlayer src={activeStreamUrl} title={episode.title} />
          ) : (
            <>
              <iframe
                key={activeStreamUrl}
                src={activeStreamUrl}
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="absolute inset-0 z-0 h-full w-full"
                title={episode.title}
              />
              {shieldOn ? (
                <button
                  aria-label="Putar video"
                  onClick={() => setShieldOn(false)}
                  className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-black/60 transition hover:bg-black/40"
                >
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-500 text-white shadow-lg transition hover:scale-105">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                </button>
              ) : null}
            </>
          )
        ) : (
          <div className="absolute inset-0 z-0 flex items-center justify-center px-6 text-center text-sm text-white">
            Player episode ini belum tersedia dari sumbernya.
          </div>
        )}
      </section>

      <div className="card-surface rounded-2xl p-4">
        <div className="flex items-center gap-2">
          <Clapperboard size={16} className="text-cyan-500 dark:text-cyan-300" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Server Nonton</h2>
          {activeServer ? (
            <span className="rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 px-2.5 py-1 text-[11px] font-bold text-white">
              {activeServer.title.replace(/\s+Default$/i, '')}
            </span>
          ) : null}
        </div>
        {servers.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {servers.map((server, index) => {
              const isActive = activeServer?.serverId === server.serverId;
              return (
                <button
                  key={`${server.serverId}-${index}`}
                  onClick={() => handleServerChange(server)}
                  className={`rounded-full px-4 py-2 text-[13px] font-bold transition ${
                    isActive
                      ? 'btn-gradient text-white'
                      : 'card-surface text-slate-700 hover:ring-1 hover:ring-cyan-400/40 dark:text-slate-200'
                  }`}
                >
                  Server {index + 1}
                  {server.quality && server.quality !== 'Default' ? ` • ${server.quality}` : ''}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-2 text-[13px] text-slate-500 dark:text-slate-400">
            Belum ada server tambahan dari sumbernya; player di atas memakai server bawaan episode.
          </p>
        )}
      </div>
    </div>
  );
}
