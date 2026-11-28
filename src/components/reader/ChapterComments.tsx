"use client";

import { useEffect, useState, memo } from "react";
import { MessageSquare, ThumbsUp, ChevronDown, ChevronUp, RefreshCw, Clock } from "lucide-react";

type ReplyUser = {
  nick: string;
  link: string;
  avatar: string;
};

type CommentItem = {
  status: string;
  comment: string; // HTML format
  link: string;
  nick: string;
  pid: number | null;
  rid: number | null;
  user_id: number;
  sticky: boolean | null;
  like: number;
  objectId: number;
  level: number;
  type: string;
  label: string | null;
  avatar: string;
  orig: string;
  time: number; // timestamp in ms
  children?: CommentItem[];
  reply_user?: ReplyUser;
};

export type ThemeType = "auto" | "white" | "gray" | "black";

type CommentsProps = {
  id: string;
  provider?: string;
  type?: "chapter" | "series";
  theme?: ThemeType;
};

function formatCommentTime(timestamp: number) {
  try {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "Just now";
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return "Yesterday";
    if (diffInDays < 7) return `${diffInDays}d ago`;

    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  } catch (e) {
    return "Some time ago";
  }
}
  
export default function Comments({ id, provider = "shinigami", type = "chapter", theme = "auto" }: CommentsProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const fetchComments = async (pageNum: number, append = false) => {
    if (pageNum === 1) {
      setIsLoading(true);
    } else {
      setIsLoadingMore(true);
    }
    setError("");

    try {
      const res = await fetch(`/api/comments/${id}?provider=${provider}&type=${type}&page=${pageNum}&pageSize=10`);
      if (!res.ok) throw new Error("Failed to load comments from stream");
      const json = await res.json();

      if (json.success && json.data) {
        const responseData = json.data.data;
        const total = responseData.count || 0;
        const pages = responseData.totalPages || 1;
        const list = responseData.data || [];

        setTotalCount(total);
        setTotalPages(pages);
        
        if (append) {
          setComments((prev) => [...prev, ...list]);
        } else {
          setComments(list);
        }
      } else {
        throw new Error(json.error?.message || "Failed to parse comments payload");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while loading comments.");
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchComments(1, false);
  }, [id, type]);

  const handleLoadMore = () => {
    if (page < totalPages && !isLoadingMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchComments(nextPage, true);
    }
  };

  return (
    <div className={`w-full max-w-[800px] mx-auto flex flex-col gap-8 py-8 ${getContainerBg(theme)}`}>
      
      {/* Header */}
      <div className={`flex items-center justify-between pb-3 border-b ${getBorderColor(theme)}`}>
        <h3 className={`text-lg md:text-xl font-display font-extrabold flex items-center gap-2 ${getForegroundText(theme)}`}>
          <span>Comments</span>
          <span className={`text-muted-text text-sm md:text-base font-bold ${getSurfaceBg(theme)} px-2.5 py-0.5 rounded-full`}>{totalCount}</span>
        </h3>
        
        <button
          onClick={() => fetchComments(1, false)}
          className={`p-2 rounded-full flex items-center justify-center transition-all cursor-pointer ${
            theme === "white"
              ? "hover:bg-slate-100 text-slate-500"
              : `${getSurfaceHoverBg(theme)} text-muted-text hover:text-accent-green`
          }`}
          title="Refresh Comments"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin text-accent-green" : ""}`} />
        </button>
      </div>

      {/* Main Comment area */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-3">
          <RefreshCw className="h-6 w-6 text-accent-green animate-spin" />
          <p className="text-xs text-muted-text font-medium">Loading comments...</p>
        </div>
      ) : error ? (
        <div className="text-center py-10 flex flex-col items-center gap-3">
          <div className="text-red-500 bg-red-500/5 px-4 py-2 rounded-xl border border-red-500/10 text-xs font-bold">
            {error}
          </div>
          <button
            onClick={() => fetchComments(1, false)}
            className="flex items-center gap-2 h-9 px-4 rounded-xl bg-accent-green hover:bg-green-600 text-xs font-bold text-zinc-950 transition-colors mt-2"
          >
            <span>Retry Connection</span>
          </button>
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-12 flex flex-col items-center justify-center gap-3">
          <div className={`h-12 w-12 rounded-full flex items-center justify-center ${theme === 'white' ? 'bg-slate-50' : getSurfaceBg(theme)}`}>
            <MessageSquare className={`h-5 w-5 ${getMutedText(theme)}`} />
          </div>
          <h4 className={`text-sm font-bold ${getForegroundText(theme)}`}>No comments yet</h4>
          <p className="text-xs text-muted-text max-w-xs leading-relaxed font-medium">
            Be the first to share your thoughts on this chapter!
          </p>
        </div>
      ) : (
        <div className="flex flex-col">
          {comments.map((item, index) => (
            <div key={item.objectId} className={`${index !== 0 ? `pt-6 mt-6 border-t ${getBorderColor(theme)}` : ''}`}>
              <CommentCard item={item} theme={theme} />
            </div>
          ))}

          {/* Load More Button */}
          {page < totalPages && (
            <button
              disabled={isLoadingMore}
              onClick={handleLoadMore}
              className={`w-full mt-8 h-11 rounded-full border text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-2 ${
                theme === "white"
                  ? "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                  : `${getSurfaceBg(theme)} border-border-dark/60 ${getSurfaceHoverBg(theme)} ${getForegroundText(theme)} hover:text-accent-green`
              }`}
            >
              {isLoadingMore ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin text-accent-green" />
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" />
                  <span>Show More Comments</span>
                </>
              )}
            </button>
          )}
        </div>
      )}

    </div>
  );
}

// Theme styling helpers
const getContainerBg = (theme: ThemeType) => {
  switch (theme) {
    case "black": return "bg-transparent text-zinc-300";
    case "gray": return "bg-transparent text-zinc-100";
    case "white": return "bg-transparent text-slate-800";
    case "auto": default: return "bg-transparent text-foreground";
  }
};

const getMutedText = (theme: ThemeType) => {
  switch (theme) {
    case "black": return "text-zinc-500";
    case "gray": return "text-zinc-400";
    case "white": return "text-slate-500";
    case "auto": default: return "text-muted-text";
  }
};

const getBorderColor = (theme: ThemeType) => {
  switch (theme) {
    case "black": return "border-[#1c1f27]";
    case "gray": return "border-zinc-800/80";
    case "white": return "border-slate-200";
    case "auto": default: return "border-border-dark";
  }
};

const getBodyTextColor = (theme: ThemeType) => {
  switch (theme) {
    case "black": return "text-zinc-300";
    case "gray": return "text-zinc-200";
    case "white": return "text-slate-700";
    case "auto": default: return "text-foreground";
  }
};

const getForegroundText = (theme: ThemeType) => {
  switch (theme) {
    case "black": return "text-zinc-100";
    case "gray": return "text-zinc-50";
    case "white": return "text-slate-900";
    case "auto": default: return "text-foreground";
  }
};

const getSurfaceBg = (theme: ThemeType) => {
  switch (theme) {
    case "black": return "bg-[#121513]"; // Match global dark surface
    case "gray": return "bg-zinc-800/50";
    case "white": return "bg-white";
    case "auto": default: return "bg-surface";
  }
};

const getSurfaceHoverBg = (theme: ThemeType) => {
  switch (theme) {
    case "black": return "hover:bg-[#191E1B]"; // Match global dark hover
    case "gray": return "hover:bg-zinc-700/50";
    case "white": return "hover:bg-slate-50";
    case "auto": default: return "hover:bg-surface-hover";
  }
};

// Fallback avatar generator
const renderAvatar = (nick: string, avatarUrl: string) => {
  const initials = nick ? nick.trim().charAt(0).toUpperCase() : "?";
  
  return (
    <div className="relative h-9 w-9 md:h-10 md:w-10 shrink-0">
      <img
        src={avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100"}
        alt={nick}
        className="h-full w-full rounded-full object-cover border border-border-dark/5"
        onError={(e) => {
          e.currentTarget.style.display = "none";
          const placeholder = e.currentTarget.nextElementSibling as HTMLDivElement;
          if (placeholder) placeholder.style.display = "flex";
        }}
      />
      <div
        className="absolute inset-0 rounded-full bg-gradient-to-br from-accent-green to-emerald-600 text-zinc-950 flex items-center justify-center text-sm font-black border border-accent-green/20"
        style={{ display: avatarUrl ? "none" : "flex" }}
      >
        {initials}
      </div>
    </div>
  );
};

// Recursive comment card component
const countReplies = (c: CommentItem): number =>
  (c.children || []).reduce((sum, r) => sum + 1 + countReplies(r), 0);

const CommentCard = memo(({ item, theme, isChild = false }: { item: CommentItem; theme: ThemeType; isChild?: boolean }) => {
  const hasReplies = item.children && item.children.length > 0;
  const [showReplies, setShowReplies] = useState(false);
  const replyCount = countReplies(item);

  return (
    <div className="flex flex-col gap-2.5 transition-all">
      {/* Commenter info header */}
      <div className="flex items-center gap-3">
        {renderAvatar(item.nick, item.avatar)}
        
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-sm font-bold ${getForegroundText(theme)}`}>{item.nick}</span>
            {item.level > 0 && (
              <span className="text-[9px] font-black uppercase tracking-wider bg-accent-green/10 text-accent-green border border-accent-green/20 px-1 rounded">
                Lv. {item.level}
              </span>
            )}
            {item.type === "admin" && (
              <span className="text-[9px] font-black uppercase tracking-wider bg-red-500/10 text-red-500 border border-red-500/20 px-1 rounded">
                Admin
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-1.5 text-[11px] text-muted-text font-medium mt-0.5">
            <span>{formatCommentTime(item.time)}</span>
            {item.reply_user && (
              <span className={`${getMutedText(theme)} ml-0.5`}>
                · replied to <span className={`${getForegroundText(theme)} font-semibold`}>@{item.reply_user.nick}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Comment Content body */}
      <div 
        className={`text-[14px] ${getBodyTextColor(theme)} font-medium pl-0 md:pl-[52px] leading-relaxed break-words prose prose-sm ${theme === 'auto' ? 'dark:prose-invert' : (theme !== 'white' ? 'prose-invert' : '')} max-w-none transform-gpu`}
        dangerouslySetInnerHTML={{ __html: item.comment }}
      />

      {/* Action toolbar */}
      <div className="flex items-center gap-4 pl-0 md:pl-[52px] mt-0.5 text-[12px] font-bold">
        <div className={`flex items-center gap-1.5 cursor-pointer hover:text-accent-green transition-colors ${item.like > 0 ? "text-accent-green" : getMutedText(theme)}`}>
          <ThumbsUp className="h-3.5 w-3.5 active:scale-90 transition-transform" />
          <span>{item.like > 0 ? item.like : ""}</span>
        </div>
      </div>

      {/* Replies toggle */}
      {hasReplies && (
        <button
          onClick={() => setShowReplies((prev) => !prev)}
          className="flex items-center gap-1.5 pl-0 md:pl-[52px] text-[12px] font-bold text-accent-green hover:opacity-80 transition-opacity cursor-pointer w-fit"
        >
          {showReplies ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>
            {showReplies ? "Hide" : "View"} {replyCount} {replyCount === 1 ? "reply" : "replies"}
          </span>
        </button>
      )}

      {/* Render child replies */}
      {hasReplies && showReplies && (
        <div className={`flex flex-col gap-5 mt-2 pl-4 md:pl-[52px] border-l-[2px] ${theme === 'white' ? 'border-slate-100' : 'border-zinc-800/80'}`}>
          {item.children!.map((reply) => (
            <CommentCard key={reply.objectId} item={reply} theme={theme} isChild={true} />
          ))}
        </div>
      )}
    </div>
  );
});
