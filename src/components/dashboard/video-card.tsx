"use client";

import React from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  Download,
  Edit,
  Trash2,
  MoreVertical,
  Clock,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";

type VideoStatus = "draft" | "generating" | "rendering" | "completed" | "failed";

interface VideoCardProps {
  id: string;
  title: string;
  status: VideoStatus;
  thumbnailUrl?: string | null;
  durationSec?: number | null;
  createdAt: Date;
  onDelete: (id: string) => void;
  onDownload: (id: string) => void;
}

const STATUS_CONFIG: Record<VideoStatus, { label: string; color: string; icon: React.ReactNode }> = {
  draft:      { label: "Draft",      color: "bg-gray-100 text-gray-600",   icon: <Clock className="w-3 h-3" /> },
  generating: { label: "Generating", color: "bg-blue-100 text-blue-600",   icon: <Loader2 className="w-3 h-3 animate-spin" /> },
  rendering:  { label: "Rendering",  color: "bg-purple-100 text-purple-700", icon: <Loader2 className="w-3 h-3 animate-spin" /> },
  completed:  { label: "Ready",      color: "bg-green-100 text-green-700", icon: <CheckCircle2 className="w-3 h-3" /> },
  failed:     { label: "Failed",     color: "bg-red-100 text-red-600",     icon: <AlertCircle className="w-3 h-3" /> },
};

export function VideoCard({
  id,
  title,
  status,
  thumbnailUrl,
  durationSec,
  createdAt,
  onDelete,
  onDownload,
}: VideoCardProps) {
  const cfg = STATUS_CONFIG[status];
  const isProcessing = status === "generating" || status === "rendering";

  return (
    <Card className="overflow-hidden group hover:shadow-md transition-shadow">
      {/* Thumbnail */}
      <div className="relative aspect-[9/16] bg-muted overflow-hidden">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={title}
            className="w-full h-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {isProcessing ? (
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">{cfg.label}…</p>
              </div>
            ) : (
              <div className="text-4xl">🎬</div>
            )}
          </div>
        )}

        {/* Duration badge */}
        {durationSec && (
          <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded font-mono">
            {Math.floor(durationSec / 60)}:{String(durationSec % 60).padStart(2, "0")}
          </div>
        )}

        {/* Processing overlay */}
        {isProcessing && (
          <div className="absolute inset-0 bg-background/60 backdrop-blur-sm" />
        )}
      </div>

      <CardContent className="p-3 space-y-2">
        {/* Title */}
        <div className="font-medium text-sm truncate" title={title}>
          {title || "Untitled video"}
        </div>

        {/* Status + date */}
        <div className="flex items-center justify-between">
          <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium", cfg.color)}>
            {cfg.icon}
            {cfg.label}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5">
          {status === "completed" && (
            <Link href={`/videos/${id}/edit`} className="flex-1">
              <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1.5">
                <Edit className="w-3 h-3" /> Edit
              </Button>
            </Link>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="ghost" className="h-8 w-8 p-0 shrink-0">
                <MoreVertical className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {status === "completed" && (
                <DropdownMenuItem onClick={() => onDownload(id)}>
                  <Download className="w-3.5 h-3.5 mr-2" /> Download
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => onDelete(id)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
