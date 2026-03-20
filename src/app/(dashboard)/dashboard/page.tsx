"use client";

import React, { useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VideoCard } from "@/components/dashboard/video-card";
import { api } from "@/lib/trpc/client";
import { Plus, Video } from "lucide-react";

export default function DashboardPage() {
  const utils = api.useUtils();
  const { data, isLoading } = api.videos.list.useQuery({ page: 1, limit: 20 });

  const deleteMutation = api.videos.delete.useMutation({
    onSuccess: () => { toast.success("Video deleted"); utils.videos.list.invalidate(); },
    onError: () => toast.error("Failed to delete video"),
  });

  const handleDownload = useCallback(async (id: string) => {
    try {
      const result = await utils.videos.getDownloadUrl.fetch({ id });
      window.open(result.url, "_blank");
    } catch { toast.error("Failed to get download link"); }
  }, [utils]);

  const videos = data?.videos ?? [];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black">My Videos</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{videos.length} video{videos.length !== 1 ? "s" : ""}</p>
        </div>
        <Link href="/create"><Button className="gap-2"><Plus className="w-4 h-4" />Create video</Button></Link>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (<div key={i} className="aspect-[9/16] rounded-xl bg-muted animate-pulse" />))}
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-24">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4"><Video className="w-8 h-8 text-muted-foreground" /></div>
          <h3 className="font-semibold text-lg mb-2">No videos yet</h3>
          <p className="text-muted-foreground mb-6">Create your first AI-generated video in seconds.</p>
          <Link href="/create"><Button className="gap-2"><Plus className="w-4 h-4" /> Create your first video</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {videos.map((video) => (
            <VideoCard key={video.id} id={video.id} title={video.title ?? "Untitled"}
              status={video.status as "draft" | "generating" | "rendering" | "completed" | "failed"}
              thumbnailUrl={video.thumbnailUrl} durationSec={video.durationSec}
              createdAt={video.createdAt ?? new Date()}
              onDelete={(id) => deleteMutation.mutate({ id })} onDownload={handleDownload} />
          ))}
        </div>
      )}
    </div>
  );
}
