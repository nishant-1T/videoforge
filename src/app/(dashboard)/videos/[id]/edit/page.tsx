"use client";

import React, { use, useCallback, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { api } from "@/lib/trpc/client";
import { ArrowLeft, Download, RefreshCw, Loader2 } from "lucide-react";

interface EditPageProps {
  params: Promise<{ id: string }>;
}

export default function VideoEditPage({ params }: EditPageProps) {
  const { id } = use(params);
  const utils = api.useUtils();

  const { data, isLoading } = api.videos.get.useQuery({ id });
  const [editedScenes, setEditedScenes] = useState<Record<number, string>>({});

  const updateMutation = api.videos.update.useMutation({
    onSuccess: () => utils.videos.get.invalidate({ id }),
  });

  const rerenderMutation = api.videos.rerender.useMutation({
    onSuccess: () => toast.success("Re-render started. Check dashboard for progress."),
    onError: (e) => toast.error(e.message),
  });

  const handleDownload = useCallback(async () => {
    try {
      const result = await utils.videos.getDownloadUrl.fetch({ id });
      window.open(result.url, "_blank");
    } catch { toast.error("Failed to get download link"); }
  }, [utils, id]);

  function handleRerender() {
    if (!data) return;
    const scenes = (data.remotionInputProps as { scenes: { narration: string }[] } | null)?.scenes;
    if (scenes && Object.keys(editedScenes).length > 0) {
      const updatedProps = {
        ...(data.remotionInputProps as object ?? {}),
        scenes: scenes.map((scene, i) => ({ ...scene, narration: editedScenes[i] ?? scene.narration })),
      };
      updateMutation.mutate({ id, remotionInputProps: updatedProps }, {
        onSuccess: () => rerenderMutation.mutate({ id }),
      });
    } else {
      rerenderMutation.mutate({ id });
    }
  }

  if (isLoading) return (<div className="flex items-center justify-center h-96"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /></div>);
  if (!data) return (<div className="p-8 text-center"><p className="text-muted-foreground">Video not found.</p><Link href="/dashboard"><Button variant="outline" className="mt-4">Back to dashboard</Button></Link></div>);

  const scenes = (data.remotionInputProps as { scenes: { narration: string; imageUrl: string }[] } | null)?.scenes ?? [];

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard"><Button variant="ghost" size="sm" className="gap-1.5"><ArrowLeft className="w-4 h-4" /> Dashboard</Button></Link>
          <Separator orientation="vertical" className="h-5" />
          <h1 className="font-bold text-lg truncate max-w-xs">{data.title ?? "Untitled"}</h1>
          <Badge variant={data.status === "completed" ? "default" : "secondary"}>{data.status}</Badge>
        </div>
        <div className="flex items-center gap-2">
          {data.status === "completed" && (
            <>
              <Button variant="outline" size="sm" onClick={handleDownload} className="gap-1.5"><Download className="w-3.5 h-3.5" />Download</Button>
              <Button size="sm" onClick={handleRerender} disabled={rerenderMutation.isPending || updateMutation.isPending} className="gap-1.5">
                {rerenderMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Re-render (3 credits)
              </Button>
            </>
          )}
        </div>
      </div>
      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div>
          {data.videoUrl ? (
            <div className="rounded-2xl overflow-hidden bg-black aspect-[9/16] max-w-sm mx-auto lg:mx-0">
              <video src={data.videoUrl} controls className="w-full h-full" poster={data.thumbnailUrl ?? undefined} />
            </div>
          ) : (
            <div className="rounded-2xl bg-muted aspect-[9/16] max-w-sm mx-auto lg:mx-0 flex items-center justify-center">
              <div className="text-center"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-2" /><p className="text-sm text-muted-foreground">{data.status === "rendering" ? "Rendering video…" : "Processing…"}</p></div>
            </div>
          )}
        </div>
        <div className="space-y-4">
          <h2 className="font-semibold text-base">Edit scenes</h2>
          <p className="text-sm text-muted-foreground">Edit narration text, then click "Re-render" to apply changes. Costs 3 credits.</p>
          {scenes.length === 0 ? (<p className="text-sm text-muted-foreground">No scene data available.</p>) :
            scenes.map((scene, i) => (
              <Card key={i}>
                <CardHeader className="pb-2 flex-row items-center gap-2">
                  <Badge variant="outline" className="shrink-0">Scene {i + 1}</Badge>
                  {scene.imageUrl && <img src={scene.imageUrl} alt="" className="w-10 h-10 rounded object-cover" />}
                </CardHeader>
                <CardContent className="pt-0">
                  <textarea value={editedScenes[i] ?? scene.narration} onChange={(e) => setEditedScenes((prev) => ({ ...prev, [i]: e.target.value }))} rows={3} className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary transition" />
                </CardContent>
              </Card>
            ))}
        </div>
      </div>
    </div>
  );
}
