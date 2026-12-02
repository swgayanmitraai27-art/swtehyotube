'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  FolderOpen,
  CalendarClock,
  Sparkles,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Play,
  Square,
  Youtube,
  RefreshCw,
  Trash2,
  ExternalLink,
  ShieldAlert,
  Clock,
  FileVideo,
  Wand2,
} from 'lucide-react';

interface QueuedVideo {
  id: string;
  file: File;
  fileName: string;
  fileSize: number;
  dayNumber: number | null;
  topicHint: string;
  selected: boolean;
  title: string;
  description: string;
  tags: string;
  customScheduleLocal?: string; // optional manual override YYYY-MM-DDTHH:mm
  status: 'pending' | 'generating' | 'ready' | 'uploading' | 'completed' | 'failed' | 'already_uploaded';
  progress: number;
  error?: string;
  youtubeUrl?: string;
  scheduledDisplay?: string;
}

interface UploadedHistoryItem {
  videoId: string;
  fileName: string;
  title: string;
  publishAt: string;
  uploadedAt: number;
}

const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB (multiple of 256 KB, safely under Vercel 4.5 MB limit)

const VIDEO_EXTENSIONS = ['.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v', '.mpeg', '.mpg'];

function isVideoFile(file: File): boolean {
  if (file.type && file.type.startsWith('video/')) return true;
  const lower = file.name.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function parseDayAndTopic(fileName: string): { dayNumber: number | null; topicHint: string } {
  const withoutExt = fileName.replace(/\.[^.]+$/, '').trim();

  // Match "Day 1", "Day-02", "day_3", "D1", etc.
  const dayMatch = withoutExt.match(/(?:^|[\s_\-])(?:day|d)[\s_\-]*(\d{1,3})\b/i);
  let dayNumber: number | null = dayMatch ? parseInt(dayMatch[1], 10) : null;

  // Fallback: leading number like "01 - Math Trick" or "1. GK"
  if (dayNumber === null) {
    const leadNum = withoutExt.match(/^(\d{1,3})(?:[\s._\-]+|$)/);
    if (leadNum) {
      dayNumber = parseInt(leadNum[1], 10);
    }
  }

  let topicHint = withoutExt
    .replace(/^(?:day|d)[\s_\-]*\d{1,3}[\s_\-:–—]*/i, '')
    .replace(/^\d{1,3}[\s._\-:–—]+/, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!topicHint) {
    topicHint = withoutExt.replace(/[_-]+/g, ' ').trim();
  }

  return { dayNumber, topicHint };
}

function getTomorrowDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatLocalDateTimeInput(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export default function BulkSchedulerPage() {
  const { user, profile, isYouTubeConnected, connectYouTubeChannel } = useAuth();
  const folderInputRef = useRef<HTMLInputElement>(null);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const stopRequestedRef = useRef(false);

  const [checkingScope, setCheckingScope] = useState(true);
  const [hasUploadScope, setHasUploadScope] = useState(false);
  const [uploadedHistory, setUploadedHistory] = useState<UploadedHistoryItem[]>([]);

  const [videos, setVideos] = useState<QueuedVideo[]>([]);
  const [startDate, setStartDate] = useState<string>(getTomorrowDateStr);
  const [dailyTime, setDailyTime] = useState<string>('18:00');
  const [videosPerDay, setVideosPerDay] = useState<number>(1);
  const [batchLimit, setBatchLimit] = useState<number>(7);
  const [dateMappingMode, setDateMappingMode] = useState<'by_day_number' | 'sequential'>('by_day_number');

  const [isShort, setIsShort] = useState<boolean>(true);
  const [categoryId, setCategoryId] = useState<string>('27');
  const [aiLanguage, setAiLanguage] = useState<string>('hinglish');
  const [madeForKids, setMadeForKids] = useState<boolean>(false);
  const [channelNiche, setChannelNiche] = useState<string>('edtech');
  const [channelAbout, setChannelAbout] = useState<string>('');
  const [appLink, setAppLink] = useState<string>('');
  const [websiteLink, setWebsiteLink] = useState<string>('');
  const [extraInstructions, setExtraInstructions] = useState<string>('');
  const [fixedFooter, setFixedFooter] = useState<string>('');

  const [generatingAI, setGeneratingAI] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);

  // Restore saved scheduler channel context from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('swomniverse_scheduler_profile_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.channelNiche) setChannelNiche(parsed.channelNiche);
        if (parsed.channelAbout) setChannelAbout(parsed.channelAbout);
        if (parsed.appLink) setAppLink(parsed.appLink);
        if (parsed.websiteLink) setWebsiteLink(parsed.websiteLink);
        if (parsed.aiLanguage) setAiLanguage(parsed.aiLanguage);
        if (parsed.fixedFooter) setFixedFooter(parsed.fixedFooter);
      }
    } catch {
      // ignore localStorage error
    }
  }, []);

  // Persist scheduler channel context locally so user doesn't have to retype every day
  useEffect(() => {
    try {
      localStorage.setItem(
        'swomniverse_scheduler_profile_v1',
        JSON.stringify({ channelNiche, channelAbout, appLink, websiteLink, aiLanguage, fixedFooter })
      );
    } catch {
      // ignore localStorage error
    }
  }, [channelNiche, channelAbout, appLink, websiteLink, aiLanguage, fixedFooter]);

  const loadUploadStatus = async () => {
    if (!user?.uid) return;
    setCheckingScope(true);
    try {
      const res = await fetch(`/api/youtube/upload-status?uid=${encodeURIComponent(user.uid)}`);
      const data = await res.json();
      if (data.success) {
        setHasUploadScope(Boolean(data.hasUploadScope));
        setUploadedHistory(Array.isArray(data.uploadedHistory) ? data.uploadedHistory : []);
        if (data.personaDefaults) {
          setChannelAbout((prev) => prev || data.personaDefaults.channelAbout || '');
          setChannelNiche((prev) => prev || data.personaDefaults.channelNiche || 'edtech');
          setAppLink((prev) => prev || data.personaDefaults.appLink || '');
          setWebsiteLink((prev) => prev || data.personaDefaults.websiteLink || '');
          if (data.personaDefaults.languageMode) {
            setAiLanguage((prev) => prev || data.personaDefaults.languageMode);
          }
        }
      }
    } catch (err) {
      console.error('Failed to check upload status:', err);
    } finally {
      setCheckingScope(false);
    }
  };

  useEffect(() => {
    loadUploadStatus();
  }, [user?.uid, isYouTubeConnected]);

  const uploadedFileNameMap = useMemo(() => {
    const map = new Map<string, UploadedHistoryItem>();
    for (const item of uploadedHistory) {
      if (item.fileName) {
        map.set(item.fileName.toLowerCase(), item);
      }
    }
    return map;
  }, [uploadedHistory]);

  const computeScheduleLocal = (
    video: QueuedVideo,
    activeIndex: number
  ): string => {
    if (video.customScheduleLocal) return video.customScheduleLocal;

    const [y, m, d] = startDate.split('-').map(Number);
    const [hh, mm] = dailyTime.split(':').map(Number);
    if (!y || !m || !d) return '';

    const base = new Date(y, m - 1, d, hh || 18, mm || 0, 0, 0);
    let dayOffset = 0;

    if (dateMappingMode === 'by_day_number' && video.dayNumber && video.dayNumber >= 1) {
      dayOffset = Math.floor((video.dayNumber - 1) / Math.max(1, videosPerDay));
      const slotInDay = (video.dayNumber - 1) % Math.max(1, videosPerDay);
      base.setDate(base.getDate() + dayOffset);
      base.setHours(base.getHours() + slotInDay * 3); // 3h spacing if >1 video/day
    } else {
      dayOffset = Math.floor(activeIndex / Math.max(1, videosPerDay));
      const slotInDay = activeIndex % Math.max(1, videosPerDay);
      base.setDate(base.getDate() + dayOffset);
      base.setHours(base.getHours() + slotInDay * 3);
    }

    return formatLocalDateTimeInput(base);
  };

  // Recompute display schedule string for active items cleanly
  const videosWithSchedule = useMemo(() => {
    let activeIdx = 0;
    return videos.map((v) => {
      if (v.status === 'already_uploaded' || v.status === 'completed') {
        return v;
      }
      const localStr = computeScheduleLocal(v, v.selected ? activeIdx++ : activeIdx);
      return {
        ...v,
        scheduledDisplay: localStr,
      };
    });
  }, [videos, startDate, dailyTime, videosPerDay, dateMappingMode]);

  const handleFilesPicked = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const picked = Array.from(fileList).filter(isVideoFile);
    if (picked.length === 0) {
      setBannerMsg({
        type: 'error',
        text: 'Selected folder mein koi supported video file (.mp4, .mov, .mkv, .webm) nahi mili.',
      });
      return;
    }

    const parsed: QueuedVideo[] = picked.map((file, idx) => {
      const { dayNumber, topicHint } = parseDayAndTopic(file.name);
      const prev = uploadedFileNameMap.get(file.name.toLowerCase());
      const defaultTitle = [dayNumber ? `Day ${dayNumber}` : '', topicHint, isShort ? '#Shorts' : '']
        .filter(Boolean)
        .join(' - ')
        .slice(0, 100);

      return {
        id: `${file.name}_${file.size}_${idx}`,
        file,
        fileName: file.name,
        fileSize: file.size,
        dayNumber,
        topicHint,
        selected: !prev,
        title: prev?.title || defaultTitle,
        description: [
          `${topicHint}\n\nLike, Share & Subscribe! ${isShort ? '#Shorts' : ''}`.trim(),
          appLink.trim() ? `📲 Download Our App: ${appLink.trim()}` : '',
          websiteLink.trim() ? `🌐 Website / Course: ${websiteLink.trim()}` : '',
          fixedFooter.trim(),
        ]
          .filter(Boolean)
          .join('\n\n'),
        tags: [topicHint, profile?.channelTitle || '', isShort ? 'Shorts' : ''].filter(Boolean).join(', '),
        status: prev ? 'already_uploaded' : 'pending',
        progress: prev ? 100 : 0,
        youtubeUrl: prev?.videoId ? `https://www.youtube.com/watch?v=${prev.videoId}` : undefined,
        scheduledDisplay: prev?.publishAt ? prev.publishAt : undefined,
      };
    });

    // Sort by Day number ascending, then alphabetically
    parsed.sort((a, b) => {
      if (a.dayNumber !== null && b.dayNumber !== null) return a.dayNumber - b.dayNumber;
      if (a.dayNumber !== null) return -1;
      if (b.dayNumber !== null) return 1;
      return a.fileName.localeCompare(b.fileName, undefined, { numeric: true });
    });

    setVideos(parsed);
    const alreadyCount = parsed.filter((p) => p.status === 'already_uploaded').length;
    setBannerMsg({
      type: 'success',
      text: `${parsed.length} videos folder se load ho gayi hain${alreadyCount > 0 ? ` (${alreadyCount} pehle se uploaded/scheduled hain)` : ''}. Ab "Generate AI Titles & Captions" par click karein!`,
    });
  };

  const handleGenerateAllMetadata = async () => {
    const targets = videosWithSchedule.filter(
      (v) => v.selected && v.status !== 'completed' && v.status !== 'already_uploaded'
    );
    if (targets.length === 0) {
      setBannerMsg({ type: 'error', text: 'Kam se kam 1 un-uploaded video select karein.' });
      return;
    }

    setGeneratingAI(true);
    setBannerMsg({
      type: 'info',
      text: `Google Gemma AI ${targets.length} videos ke liye SEO Title, Caption aur Tags likh raha hai...`,
    });

    try {
      // Process in batches of 15
      for (let i = 0; i < targets.length; i += 15) {
        const chunk = targets.slice(i, i + 15);
        setVideos((prev) =>
          prev.map((v) => (chunk.some((c) => c.id === v.id) ? { ...v, status: 'generating' } : v))
        );

        const res = await fetch('/api/ai/generate-video-meta', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: user?.uid,
            videos: chunk.map((c) => ({
              id: c.id,
              fileName: c.fileName,
              dayNumber: c.dayNumber,
              topicHint: c.topicHint,
            })),
            isShort,
            language: aiLanguage,
            channelAbout,
            channelNiche,
            appLink,
            websiteLink,
            extraInstructions,
            fixedFooter,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'AI metadata generation failed');
        }

        const metaMap = data.metadataById || {};
        setVideos((prev) =>
          prev.map((v) => {
            const generated = metaMap[v.id];
            if (!generated) return v;
            return {
              ...v,
              title: generated.title || v.title,
              description: generated.description || v.description,
              tags: Array.isArray(generated.tags) ? generated.tags.join(', ') : v.tags,
              status: 'ready',
            };
          })
        );
      }

      setBannerMsg({
        type: 'success',
        text: `Sabhi ${targets.length} videos ke AI Title, Caption aur Tags ready ho gaye! Preview check karke "Start Auto-Upload & Schedule" dabayein.`,
      });
    } catch (err: any) {
      setBannerMsg({ type: 'error', text: err.message || 'AI generation error' });
      setVideos((prev) => prev.map((v) => (v.status === 'generating' ? { ...v, status: 'pending' } : v)));
    } finally {
      setGeneratingAI(false);
    }
  };

  const uploadSingleVideo = async (video: QueuedVideo): Promise<'ok' | 'limit' | 'scope' | 'error'> => {
    const localSchedule = video.scheduledDisplay || '';
    const publishDate = localSchedule ? new Date(localSchedule) : null;
    const publishAtIso =
      publishDate && !Number.isNaN(publishDate.getTime()) && publishDate.getTime() > Date.now() + 60 * 1000
        ? publishDate.toISOString()
        : undefined;

    setVideos((prev) =>
      prev.map((v) => (v.id === video.id ? { ...v, status: 'uploading', progress: 1, error: undefined } : v))
    );

    const tagList = video.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    // 1. Initialize YouTube Resumable Upload session
    const initRes = await fetch('/api/youtube/init-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid: user?.uid,
        fileSize: video.fileSize,
        mimeType: video.file.type || 'video/mp4',
        title: video.title,
        description: video.description,
        tags: tagList,
        categoryId,
        publishAt: publishAtIso,
        privacyStatus: 'private',
        madeForKids,
      }),
    });

    const initData = await initRes.json();
    if (!initRes.ok || !initData.success || !initData.uploadUrl) {
      if (initData.code === 'NEED_UPLOAD_SCOPE') {
        setHasUploadScope(false);
        setVideos((prev) =>
          prev.map((v) => (v.id === video.id ? { ...v, status: 'failed', error: initData.error } : v))
        );
        return 'scope';
      }
      if (initData.code === 'UPLOAD_LIMIT_EXCEEDED' || initData.code === 'QUOTA_EXCEEDED') {
        setVideos((prev) =>
          prev.map((v) => (v.id === video.id ? { ...v, status: 'failed', error: initData.error } : v))
        );
        return 'limit';
      }
      setVideos((prev) =>
        prev.map((v) =>
          v.id === video.id ? { ...v, status: 'failed', error: initData.error || 'Init failed' } : v
        )
      );
      return 'error';
    }

    const uploadUrl: string = initData.uploadUrl;
    const totalSize = video.fileSize;
    let start = 0;

    // 2. Stream file in 2 MB chunks via backend proxy (avoids CORS & Vercel 4.5 MB limit)
    while (start < totalSize) {
      if (stopRequestedRef.current) {
        setVideos((prev) =>
          prev.map((v) => (v.id === video.id ? { ...v, status: 'pending', progress: 0, error: 'Paused by user' } : v))
        );
        return 'error';
      }

      const end = Math.min(start + CHUNK_SIZE, totalSize);
      const blob = video.file.slice(start, end);
      const contentRange = `bytes ${start}-${end - 1}/${totalSize}`;

      const chunkRes = await fetch('/api/youtube/upload-chunk', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-upload-url': uploadUrl,
          'x-content-range': contentRange,
          'x-content-type': video.file.type || 'video/mp4',
          'x-uid': user?.uid || '',
          'x-file-name': encodeURIComponent(video.fileName),
          'x-publish-at': publishAtIso || '',
          'x-title': encodeURIComponent(video.title),
        },
        body: blob,
      });

      const chunkData = await chunkRes.json();
      if (!chunkRes.ok || !chunkData.success) {
        if (chunkData.code === 'UPLOAD_LIMIT_EXCEEDED' || chunkData.code === 'QUOTA_EXCEEDED') {
          setVideos((prev) =>
            prev.map((v) => (v.id === video.id ? { ...v, status: 'failed', error: chunkData.error } : v))
          );
          return 'limit';
        }
        setVideos((prev) =>
          prev.map((v) =>
            v.id === video.id ? { ...v, status: 'failed', error: chunkData.error || 'Upload failed' } : v
          )
        );
        return 'error';
      }

      start = end;
      const pct = Math.min(99, Math.round((start / totalSize) * 100));

      if (chunkData.status === 'completed') {
        setVideos((prev) =>
          prev.map((v) =>
            v.id === video.id
              ? {
                  ...v,
                  status: 'completed',
                  selected: false,
                  progress: 100,
                  youtubeUrl: chunkData.youtubeUrl,
                }
              : v
          )
        );
        return 'ok';
      } else {
        setVideos((prev) => prev.map((v) => (v.id === video.id ? { ...v, progress: pct } : v)));
      }
    }

    return 'ok';
  };

  const handleStartBatchUpload = async () => {
    if (!hasUploadScope) {
      setBannerMsg({
        type: 'error',
        text: 'Pehle "Grant YouTube Upload Permission" button par click karke upload permission dein.',
      });
      return;
    }

    const queue = videosWithSchedule
      .filter((v) => v.selected && v.status !== 'completed' && v.status !== 'already_uploaded')
      .slice(0, batchLimit > 0 ? batchLimit : 999);

    if (queue.length === 0) {
      setBannerMsg({ type: 'error', text: 'Upload karne ke liye koi pending video selected nahi hai.' });
      return;
    }

    stopRequestedRef.current = false;
    setIsUploading(true);
    setBannerMsg({
      type: 'info',
      text: `${queue.length} videos ka batch upload & schedule start ho gaya hai. Browser tab open rakhein...`,
    });

    let successCount = 0;
    for (const item of queue) {
      if (stopRequestedRef.current) break;
      const outcome = await uploadSingleVideo(item);
      if (outcome === 'ok') {
        successCount++;
      } else if (outcome === 'limit') {
        setBannerMsg({
          type: 'error',
          text: `YouTube channel daily upload limit / quota hit hui (${successCount} videos successfully schedule ho chuki hain). Baaki videos kal yahin se 1 click mein resume ho jayengi!`,
        });
        break;
      } else if (outcome === 'scope') {
        setBannerMsg({
          type: 'error',
          text: 'Upload permission missing hai. Kripya channel re-connect karein.',
        });
        break;
      }
    }

    if (!stopRequestedRef.current && successCount > 0) {
      setBannerMsg({
        type: 'success',
        text: `🎉 ${successCount} videos successfully YouTube par upload & schedule ho gayi hain!`,
      });
      loadUploadStatus();
    }

    setIsUploading(false);
  };

  const selectedPendingCount = videosWithSchedule.filter(
    (v) => v.selected && v.status !== 'completed' && v.status !== 'already_uploaded'
  ).length;
  const activeRunCount = Math.min(selectedPendingCount, batchLimit > 0 ? batchLimit : selectedPendingCount);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px] font-bold mb-2">
            <CalendarClock className="w-3.5 h-3.5" />
            1-Month Pack Auto-Scheduler &amp; AI Caption Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Bulk Day-Wise Video Auto-Uploader
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Apne laptop ka folder select karein (<code className="text-rose-400">Day 1</code>, <code className="text-rose-400">Day 2</code>...), Start Date daalein — AI Title/Caption likhega aur YouTube par exact date ke hisaab se automatic Schedule karega.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            disabled={isUploading}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 text-white text-xs font-bold shadow-lg shadow-rose-600/20 flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <FolderOpen className="w-4 h-4" />
            Select Laptop Folder
          </button>
          <button
            type="button"
            onClick={() => filesInputRef.current?.click()}
            disabled={isUploading}
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <FileVideo className="w-4 h-4" />
            Pick Video Files
          </button>

          {/* Hidden Inputs */}
          <input
            ref={folderInputRef}
            type="file"
            multiple
            accept="video/*"
            {...({ webkitdirectory: '', directory: '' } as any)}
            onChange={(e) => handleFilesPicked(e.target.files)}
            className="hidden"
          />
          <input
            ref={filesInputRef}
            type="file"
            multiple
            accept="video/*"
            onChange={(e) => handleFilesPicked(e.target.files)}
            className="hidden"
          />
        </div>
      </div>

      {/* Upload Permission Check Banner */}
      {!checkingScope && (!isYouTubeConnected || !hasUploadScope) && (
        <div className="p-5 rounded-2xl bg-amber-950/30 border border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-white">
                {isYouTubeConnected
                  ? 'YouTube Upload Permission Required (1-Time Re-Connect)'
                  : 'Connect Your YouTube Channel First'}
              </h3>
              <p className="text-xs text-zinc-300 mt-0.5">
                Video upload &amp; schedule karne ke liye Google OAuth par <code className="text-amber-300">youtube.upload</code> permission grant karni hogi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={connectYouTubeChannel}
            className="shrink-0 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold flex items-center gap-2 transition-colors"
          >
            <Youtube className="w-4 h-4" />
            Grant Upload Permission
          </button>
        </div>
      )}

      {/* Status Banner */}
      {bannerMsg && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2.5 ${
            bannerMsg.type === 'success'
              ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
              : bannerMsg.type === 'error'
              ? 'bg-red-950/30 border-red-500/30 text-red-300'
              : 'bg-zinc-900 border-zinc-700 text-zinc-200'
          }`}
        >
          {bannerMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          ) : bannerMsg.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          ) : (
            <RefreshCw className="w-4 h-4 shrink-0 text-rose-400 animate-spin" />
          )}
          <span>{bannerMsg.text}</span>
        </div>
      )}

      {/* Schedule & AI Settings Card */}
      <div className="rounded-3xl bg-zinc-900/60 border border-zinc-800 p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-rose-400" />
            Channel Context, Shorts &amp; Schedule Settings
          </h2>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-300">
            {isShort ? '📱 YouTube Shorts Mode (#Shorts Auto-Enabled)' : '🎬 Standard Video Mode'}
          </span>
        </div>

        {/* Channel About, Category & App Link Block */}
        <div className="p-4 rounded-2xl bg-zinc-950/70 border border-zinc-800 space-y-4 text-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-bold text-amber-300 flex items-center gap-1.5 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Channel ke Bare Mein &amp; Links (AI Title + Caption Isi Se Likhega)
            </h3>
            <span className="text-[11px] text-zinc-400">Auto-saved in browser</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-zinc-300 font-semibold mb-1.5">Channel Category / Niche</label>
              <select
                value={channelNiche}
                onChange={(e) => setChannelNiche(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
              >
                <option value="edtech">Education / Coaching / Study</option>
                <option value="tech">Tech, Coding &amp; AI Tools</option>
                <option value="motivation">Motivation &amp; Self-Growth</option>
                <option value="finance">Finance, Business &amp; Earning</option>
                <option value="gaming">Gaming &amp; Esports</option>
                <option value="entertainment">Entertainment / Comedy</option>
                <option value="vlog_lifestyle">Daily Vlogs &amp; Lifestyle</option>
                <option value="news_facts">Facts, GK &amp; Current Affairs</option>
                <option value="health_fitness">Health, Yoga &amp; Fitness</option>
                <option value="bhakti_spiritual">Devotional / Spiritual</option>
              </select>
            </div>

            <div>
              <label className="block text-zinc-300 font-semibold mb-1.5">
                App Download Link (Play Store / App URL)
              </label>
              <input
                type="url"
                value={appLink}
                onChange={(e) => setAppLink(e.target.value)}
                placeholder="https://play.google.com/store/apps/details?id=..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div>
              <label className="block text-zinc-300 font-semibold mb-1.5">
                Website / Course / Telegram Link
              </label>
              <input
                type="url"
                value={websiteLink}
                onChange={(e) => setWebsiteLink(e.target.value)}
                placeholder="https://swgayanbhumi.in or https://t.me/..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-zinc-300 font-semibold mb-1.5">
              Apne Channel ke Bare Mein Likhein (About Channel — AI Title &amp; Description Isi Base Par Banayega)
            </label>
            <textarea
              rows={2}
              value={channelAbout}
              onChange={(e) => setChannelAbout(e.target.value)}
              placeholder="e.g. Hamara channel students ko daily 1-minute Shorts me Math tricks, GK aur competitive exam preparation karata hai. Audience ko app download karne aur comment me doubt puchne ke liye motivate karein."
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">Start Date (Day 1)</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">Daily Publish Time</label>
            <input
              type="time"
              value={dailyTime}
              onChange={(e) => setDailyTime(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">YouTube Par Roj Kitni Publish Hon</label>
            <select
              value={videosPerDay}
              onChange={(e) => setVideosPerDay(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
            >
              <option value={1}>1 Video / Day (1-Month Pack)</option>
              <option value={2}>2 Videos / Day</option>
              <option value={3}>3 Videos / Day</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">1 Baar Mein Kitni Upload Karein</label>
            <select
              value={batchLimit}
              onChange={(e) => setBatchLimit(Number(e.target.value))}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
            >
              <option value={7}>7 Videos / Run (Safe Daily Batch)</option>
              <option value={10}>10 Videos / Run</option>
              <option value={15}>15 Videos / Run</option>
              <option value={30}>30 Videos / Run (Full 1 Month)</option>
              <option value={0}>All Selected Videos</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">Date Calculation Mode</label>
            <select
              value={dateMappingMode}
              onChange={(e) => setDateMappingMode(e.target.value as any)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
            >
              <option value="by_day_number">By Filename Day Number (Day 1, Day 2...)</option>
              <option value="sequential">Sequential from Start Date</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">Video Format</label>
            <select
              value={isShort ? 'short' : 'long'}
              onChange={(e) => setIsShort(e.target.value === 'short')}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
            >
              <option value="short">YouTube Shorts (#Shorts)</option>
              <option value="long">Long / Standard Video</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">AI Caption Language</label>
            <select
              value={aiLanguage}
              onChange={(e) => setAiLanguage(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
            >
              <option value="hinglish">Hinglish (Best for India)</option>
              <option value="hindi">Hindi (Devanagari)</option>
              <option value="english">English</option>
            </select>
          </div>

          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">YouTube Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-rose-500"
            >
              <option value="27">Education</option>
              <option value="28">Science &amp; Technology</option>
              <option value="24">Entertainment</option>
              <option value="22">People &amp; Blogs</option>
              <option value="20">Gaming</option>
              <option value="26">Howto &amp; Style</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">
              AI Extra Instructions (Optional)
            </label>
            <input
              type="text"
              value={extraInstructions}
              onChange={(e) => setExtraInstructions(e.target.value)}
              placeholder="e.g. Include exam motivation hook and ask viewers to comment their answer"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
            />
          </div>
          <div>
            <label className="block text-zinc-400 font-semibold mb-1.5">
              Fixed Footer / Links in Every Caption (Optional)
            </label>
            <input
              type="text"
              value={fixedFooter}
              onChange={(e) => setFixedFooter(e.target.value)}
              placeholder="e.g. Download App: https://... | Join Telegram: https://..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:border-rose-500"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={madeForKids}
            onChange={(e) => setMadeForKids(e.target.checked)}
            className="w-4 h-4 accent-rose-500 rounded"
          />
          <span>Made for Kids (unchecked recommended for normal channels)</span>
        </label>
      </div>

      {/* Action Toolbar */}
      {videosWithSchedule.length > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
          <div className="text-xs text-zinc-300 space-y-0.5">
            <p className="font-bold text-white">
              {videosWithSchedule.length} Videos Loaded • {selectedPendingCount} Selected Pending
            </p>
            <p className="text-zinc-400">
              Is run mein <strong className="text-rose-400">{activeRunCount}</strong> videos upload hokar YouTube par Scheduled hongi (Quota: ~{(activeRunCount * 1600).toLocaleString()} units).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGenerateAllMetadata}
              disabled={generatingAI || isUploading || selectedPendingCount === 0}
              className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50"
            >
              <Wand2 className={`w-4 h-4 ${generatingAI ? 'animate-spin' : ''}`} />
              {generatingAI ? 'Generating AI...' : 'Generate AI Titles & Captions'}
            </button>

            {!isUploading ? (
              <button
                type="button"
                onClick={handleStartBatchUpload}
                disabled={activeRunCount === 0 || !hasUploadScope}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 text-white text-xs font-bold shadow-lg shadow-rose-600/20 flex items-center gap-2 transition-all disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-white" />
                Start Auto-Upload &amp; Schedule ({activeRunCount})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  stopRequestedRef.current = true;
                }}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-2 transition-all"
              >
                <Square className="w-4 h-4 fill-white" />
                Stop After Current Chunk
              </button>
            )}
          </div>
        </div>
      )}

      {/* Video Queue List */}
      {videosWithSchedule.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto">
            <UploadCloud className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-white">Koi Folder Select Nahi Hua Hai</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
            Upar <strong>&quot;Select Laptop Folder&quot;</strong> par click karke apna folder chunein jisme aapki <code className="text-rose-400">Day 1</code>, <code className="text-rose-400">Day 2</code>... videos rakhi hain.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {videosWithSchedule.map((v) => (
            <div
              key={v.id}
              className={`rounded-2xl border p-4 transition-all ${
                v.status === 'completed' || v.status === 'already_uploaded'
                  ? 'bg-emerald-950/10 border-emerald-500/30'
                  : v.status === 'uploading'
                  ? 'bg-rose-950/20 border-rose-500/50'
                  : v.status === 'failed'
                  ? 'bg-red-950/20 border-red-500/40'
                  : 'bg-zinc-900/60 border-zinc-800'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                {/* Left Info & Checkbox */}
                <div className="flex items-start gap-3 lg:w-72 shrink-0">
                  <input
                    type="checkbox"
                    checked={v.selected}
                    disabled={isUploading || v.status === 'completed' || v.status === 'already_uploaded'}
                    onChange={(e) =>
                      setVideos((prev) =>
                        prev.map((item) => (item.id === v.id ? { ...item, selected: e.target.checked } : item))
                      )
                    }
                    className="w-4 h-4 accent-rose-500 mt-1 rounded"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {v.dayNumber !== null && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">
                          Day {v.dayNumber}
                        </span>
                      )}
                      <span className="text-[10px] text-zinc-400">{formatBytes(v.fileSize)}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          v.status === 'completed' || v.status === 'already_uploaded'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : v.status === 'uploading'
                            ? 'bg-rose-500/20 text-rose-300'
                            : v.status === 'failed'
                            ? 'bg-red-500/20 text-red-300'
                            : v.status === 'ready'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {v.status === 'already_uploaded'
                          ? 'Already Uploaded ✅'
                          : v.status === 'completed'
                          ? 'Scheduled ✅'
                          : v.status === 'uploading'
                          ? `Uploading ${v.progress}%`
                          : v.status === 'generating'
                          ? 'AI Writing...'
                          : v.status === 'ready'
                          ? 'AI Ready ✨'
                          : v.status === 'failed'
                          ? 'Failed ❌'
                          : 'Pending'}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-white truncate" title={v.fileName}>
                      {v.fileName}
                    </p>

                    <div className="pt-1">
                      <label className="block text-[10px] text-zinc-500 mb-0.5">Scheduled Date &amp; Time</label>
                      <input
                        type="datetime-local"
                        disabled={isUploading || v.status === 'completed' || v.status === 'already_uploaded'}
                        value={v.customScheduleLocal ?? (v.scheduledDisplay || '')}
                        onChange={(e) =>
                          setVideos((prev) =>
                            prev.map((item) =>
                              item.id === v.id ? { ...item, customScheduleLocal: e.target.value } : item
                            )
                          )
                        }
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-zinc-200 focus:outline-none focus:border-rose-500"
                      />
                    </div>

                    {v.youtubeUrl && (
                      <a
                        href={v.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:underline pt-1"
                      >
                        View on YouTube <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {v.error && <p className="text-[11px] text-red-400 pt-1">{v.error}</p>}
                  </div>
                </div>

                {/* Editable Title, Caption & Tags */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-2">
                    <div>
                      <label className="block text-[10px] text-zinc-400 font-semibold mb-1">
                        Video Title ({v.title.length}/100)
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        disabled={isUploading || v.status === 'completed' || v.status === 'already_uploaded'}
                        value={v.title}
                        onChange={(e) =>
                          setVideos((prev) =>
                            prev.map((item) => (item.id === v.id ? { ...item, title: e.target.value } : item))
                          )
                        }
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-400 font-semibold mb-1">
                        SEO Tags (comma separated)
                      </label>
                      <input
                        type="text"
                        disabled={isUploading || v.status === 'completed' || v.status === 'already_uploaded'}
                        value={v.tags}
                        onChange={(e) =>
                          setVideos((prev) =>
                            prev.map((item) => (item.id === v.id ? { ...item, tags: e.target.value } : item))
                          )
                        }
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] text-zinc-400 font-semibold mb-1">
                      Caption / Description
                    </label>
                    <textarea
                      rows={4}
                      disabled={isUploading || v.status === 'completed' || v.status === 'already_uploaded'}
                      value={v.description}
                      onChange={(e) =>
                        setVideos((prev) =>
                          prev.map((item) => (item.id === v.id ? { ...item, description: e.target.value } : item))
                        )
                      }
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-rose-500"
                    />
                  </div>
                </div>

                {/* Remove row button */}
                {!isUploading && (
                  <button
                    type="button"
                    onClick={() => setVideos((prev) => prev.filter((item) => item.id !== v.id))}
                    className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition-colors self-start"
                    title="Remove from list"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Progress bar when uploading */}
              {v.status === 'uploading' && (
                <div className="mt-3 w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-rose-500 to-amber-500 h-full transition-all duration-300"
                    style={{ width: `${v.progress}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
