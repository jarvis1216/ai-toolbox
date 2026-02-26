"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";
import { useForm } from "react-hook-form";

// ── 类型定义 ───────────────────────────────────────────────
interface Tool {
  id?: number;
  name: string;
  description: string;
  url: string;
  image_url: string | null;
  category?: string | null;
}

interface Category {
  id: string;
  label: string;
}

// ── 分类数据 ───────────────────────────────────────────────
const CATEGORIES: Category[] = [
  { id: "all", label: "All" },
  { id: "code", label: "Code" },
  { id: "writing", label: "Writing" },
  { id: "image", label: "Image" },
  { id: "video", label: "Video" },
  { id: "audio", label: "Audio" },
  { id: "data", label: "Data" },
];

// ── 图片组件：加载失败显示蓝色占位块 ──────────────────────
function ToolImage({ imageUrl, name }: { imageUrl: string | null; name: string }) {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // imageUrl 变化时重置状态
  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
  }, [imageUrl]);

  if (!imageUrl || hasError) {
    return (
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{
          background: "linear-gradient(135deg, #1e3a5f 0%, #1d4ed8 50%, #3b82f6 100%)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.15)",
        }}
      >
        <span className="text-white font-bold text-lg select-none">
          {name.charAt(0).toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <div className="w-12 h-12 rounded-xl flex-shrink-0 overflow-hidden relative">
      {isLoading && (
        <div
          className="absolute inset-0 rounded-xl animate-pulse"
          style={{ background: "linear-gradient(135deg, #1e3a5f, #1e40af)" }}
        />
      )}
      <img
        src={imageUrl}
        alt={name}
        className="w-12 h-12 object-cover rounded-xl"
        style={{ display: isLoading ? "none" : "block" }}
        onLoad={() => setIsLoading(false)}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
      />
    </div>
  );
}

// ── 骨架屏卡片 ────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col gap-4">
      <div
        className="w-12 h-12 rounded-xl animate-pulse"
        style={{ background: "rgba(255,255,255,0.08)" }}
      />
      <div className="flex flex-col gap-2">
        <div
          className="h-4 w-2/3 rounded animate-pulse"
          style={{ background: "rgba(255,255,255,0.08)" }}
        />
        <div
          className="h-3 w-full rounded animate-pulse"
          style={{ background: "rgba(255,255,255,0.05)" }}
        />
        <div
          className="h-3 w-4/5 rounded animate-pulse"
          style={{ background: "rgba(255,255,255,0.05)" }}
        />
      </div>
      <div
        className="h-3 w-20 rounded animate-pulse mt-auto"
        style={{ background: "rgba(59,130,246,0.2)" }}
      />
    </div>
  );
}

// ── 搜索图标 ──────────────────────────────────────────────
function SearchIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

// ── 工具卡片 ──────────────────────────────────────────────
function ToolCard({ tool }: { tool: Tool }) {
  return (
    <div className="glass-card rounded-2xl p-5 flex flex-col gap-4 cursor-pointer group">
      <ToolImage imageUrl={tool.image_url} name={tool.name} />

      <div className="flex flex-col gap-1.5">
        <h3 className="text-white font-semibold text-base leading-tight">{tool.name}</h3>
        <p className="text-slate-400 text-sm leading-relaxed line-clamp-3">
          {tool.description}
        </p>
      </div>

      <a
        href={tool.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-auto text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1 w-fit"
        onClick={(e) => e.stopPropagation()}
      >
        Visit Site
        <svg
          className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
      </a>
    </div>
  );
}

// ── 表单字段类型 ──────────────────────────────────────────
interface ToolFormData {
  name: string;
  description: string;
  url: string;
  image_url: string;
}

// ── Submit Tool 弹窗 ──────────────────────────────────────
function SubmitModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ToolFormData>();

  // 点击遮罩关闭
  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  // 键盘 Esc 关闭
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const onSubmit = async (data: ToolFormData) => {
    setSubmitting(true);
    setSubmitError(null);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) {
      setSubmitError("环境变量未配置，请检查 .env.local 文件。");
      setSubmitting(false);
      return;
    }

    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { error: sbError } = await supabase.from("tools").insert([
        {
          name: data.name.trim(),
          description: data.description.trim(),
          url: data.url.trim(),
          image_url: data.image_url.trim() || null,
        },
      ]);

      if (sbError) {
        const msg = sbError.message || sbError.details || JSON.stringify(sbError);
        throw new Error(msg);
      }

      onSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSubmitError(`提交失败：${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ background: "rgba(10, 15, 30, 0.75)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
      onClick={handleOverlayClick}
    >
      <div
        className="modal-panel w-full max-w-md rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
        style={{
          background: "linear-gradient(135deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))",
          border: "1px solid rgba(255,255,255,0.12)",
          boxShadow: "0 0 60px rgba(59,130,246,0.12), 0 32px 64px rgba(0,0,0,0.6)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-white font-bold text-xl">Submit a Tool</h2>
            <p className="text-slate-400 text-sm mt-0.5">Share an AI tool with the community</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white transition-colors"
            style={{ background: "rgba(255,255,255,0.06)" }}
            aria-label="Close"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 分割线 */}
        <div style={{ height: "1px", background: "rgba(255,255,255,0.08)" }} />

        {/* 表单 */}
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>

          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-300 text-sm font-medium">
              Tool Name <span className="text-red-400">*</span>
            </label>
            <input
              {...register("name", { required: "请输入工具名称" })}
              className={`modal-input ${errors.name ? "error" : ""}`}
              placeholder="e.g. Cursor, Midjourney..."
              autoComplete="off"
            />
            {errors.name && (
              <p className="text-red-400 text-xs mt-0.5">{errors.name.message}</p>
            )}
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-300 text-sm font-medium">
              Description <span className="text-red-400">*</span>
            </label>
            <textarea
              {...register("description", { required: "请输入工具描述" })}
              className={`modal-input ${errors.description ? "error" : ""}`}
              placeholder="Brief description of what this tool does..."
              rows={3}
              style={{ resize: "vertical", minHeight: "80px" }}
            />
            {errors.description && (
              <p className="text-red-400 text-xs mt-0.5">{errors.description.message}</p>
            )}
          </div>

          {/* URL */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-300 text-sm font-medium">
              Website URL <span className="text-red-400">*</span>
            </label>
            <input
              {...register("url", {
                required: "请输入网站地址",
                pattern: { value: /^https?:\/\/.+/, message: "请输入以 http:// 或 https:// 开头的地址" },
              })}
              className={`modal-input ${errors.url ? "error" : ""}`}
              placeholder="https://example.com"
              type="url"
            />
            {errors.url && (
              <p className="text-red-400 text-xs mt-0.5">{errors.url.message}</p>
            )}
          </div>

          {/* Image URL */}
          <div className="flex flex-col gap-1.5">
            <label className="text-slate-300 text-sm font-medium">
              Image URL
              <span className="text-slate-500 font-normal ml-1">(optional)</span>
            </label>
            <input
              {...register("image_url", {
                pattern: { value: /^(https?:\/\/.+)?$/, message: "请输入有效的图片地址" },
              })}
              className={`modal-input ${errors.image_url ? "error" : ""}`}
              placeholder="https://example.com/logo.png"
              type="url"
            />
            {errors.image_url && (
              <p className="text-red-400 text-xs mt-0.5">{errors.image_url.message}</p>
            )}
          </div>

          {/* 全局错误提示 */}
          {submitError && (
            <div
              className="rounded-lg px-4 py-3 text-sm text-red-300"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}
            >
              {submitError}
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white transition-colors"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2"
              style={{
                background: submitting
                  ? "rgba(99,102,241,0.5)"
                  : "linear-gradient(135deg, #3b82f6, #6366f1)",
                boxShadow: submitting ? "none" : "0 0 20px rgba(99,102,241,0.4)",
                cursor: submitting ? "not-allowed" : "pointer",
              }}
            >
              {submitting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3V4a10 10 0 100 20v-2a8 8 0 01-8-8z" />
                  </svg>
                  Submitting...
                </>
              ) : (
                "Submit Tool"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── 主页面 ────────────────────────────────────────────────
export default function Home() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);

  // 从 Supabase 抓取数据（在 useEffect 内初始化客户端，确保只在浏览器端运行）
  const fetchTools = useCallback(async () => {
      setLoading(true);
      setError(null);

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseKey) {
        setError("环境变量未配置，请检查 .env.local 文件中的 NEXT_PUBLIC_SUPABASE_URL 和 NEXT_PUBLIC_SUPABASE_ANON_KEY。");
        setLoading(false);
        return;
      }

      try {
        const supabase = createClient(supabaseUrl, supabaseKey);
        const { data, error: sbError } = await supabase
          .from("tools")
          .select("*");

        if (sbError) {
          // 提取 PostgrestError 的真实信息
          const msg = sbError.message || sbError.details || sbError.hint || JSON.stringify(sbError);
          console.error("Supabase error:", sbError.code, msg);
          throw new Error(`[${sbError.code ?? "ERR"}] ${msg}`);
        }
        setTools(data ?? []);
      } catch (err) {
        const msg = err instanceof Error ? err.message : JSON.stringify(err);
        console.error("Supabase fetch error:", msg);

        // 针对常见错误给出具体提示
        let hint = "";
        if (msg.includes("42P01") || msg.includes("relation") || msg.includes("does not exist")) {
          hint = "Supabase 中找不到 tools 表，请确认表名正确。";
        } else if (msg.includes("42703") || msg.includes("column")) {
          hint = "表中某列不存在，请确认字段名（id / name / description / url / image_url）。";
        } else if (msg.includes("permission") || msg.includes("policy") || msg.includes("RLS") || msg === "[ERR] {}") {
          hint = "权限不足：请前往 Supabase Dashboard → Table Editor → tools → Policies，添加一条允许匿名用户读取的 Policy，或暂时关闭 RLS。";
        }

        setError(hint || `加载失败：${msg || "未知错误"}`);
      } finally {
        setLoading(false);
      }
  }, []);

  useEffect(() => {
    fetchTools();
  }, [fetchTools]);

  // 前端过滤
  const filteredTools = useMemo(() => {
    return tools.filter((tool) => {
      const matchesCategory =
        activeCategory === "all" ||
        (tool.category ?? "").toLowerCase() === activeCategory.toLowerCase();
      const matchesSearch =
        searchQuery === "" ||
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [tools, activeCategory, searchQuery]);

  return (
    <div className="relative min-h-screen" style={{ background: "#0F172A" }}>
      {/* 背景光斑 */}
      <div className="bg-glow-1" />
      <div className="bg-glow-2" />

      {/* ── 导航栏 ─────────────────────────────────────── */}
      <nav
        className="relative z-10 flex items-center justify-between px-6 py-4 md:px-10"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, #3b82f6, #6366f1)" }}
          >
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-white font-semibold text-lg tracking-tight">AI Toolbox</span>
        </div>

        <div className="flex items-center gap-3">
          <button className="text-slate-300 hover:text-white text-sm font-medium transition-colors px-3 py-1.5">
            About
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary px-4 py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90"
            style={{
              background: "linear-gradient(135deg, #3b82f6, #6366f1)",
              boxShadow: "0 0 16px rgba(99,102,241,0.35)",
            }}
          >
            Submit Tool
          </button>
        </div>
      </nav>

      {/* ── Hero 区域 ──────────────────────────────────── */}
      <header className="relative z-10 flex flex-col items-center text-center px-6 pt-16 pb-12 md:pt-20 md:pb-14">
        <h1
          className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight max-w-3xl"
          style={{ letterSpacing: "-0.02em" }}
        >
          Find the Best AI Tools for{" "}
          <span
            style={{
              background: "linear-gradient(135deg, #60a5fa, #a78bfa)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Your Workflow
          </span>
        </h1>
        <p className="mt-4 text-slate-400 text-base md:text-lg max-w-lg">
          A curated list of 100+ AI productivity powerhouses.
        </p>

        {/* 搜索框 */}
        <div
          className="search-wrapper mt-8 w-full max-w-xl rounded-xl overflow-hidden"
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <div className="flex items-center gap-3 px-4 py-3">
            <span className="text-slate-400 flex-shrink-0">
              <SearchIcon />
            </span>
            <input
              type="text"
              placeholder="Search AI writing, image generation, coding..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-white placeholder-slate-500 text-sm outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-slate-500 hover:text-slate-300 transition-colors flex-shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── 主内容区 ───────────────────────────────────── */}
      <main className="relative z-10 flex flex-col md:flex-row gap-6 px-6 pb-16 md:px-10 max-w-7xl mx-auto">

        {/* ── 分类栏（桌面竖排 / 手机横向滚动）── */}
        <aside className="md:w-36 flex-shrink-0">
          {/* 手机端 */}
          <div className="flex md:hidden gap-2 overflow-x-auto scrollbar-hide pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                  activeCategory === cat.id ? "category-active" : "text-slate-400 hover:text-white"
                }`}
                style={
                  activeCategory !== cat.id
                    ? { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }
                    : {}
                }
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* 桌面端 */}
          <div className="hidden md:flex flex-col gap-1.5 pt-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium text-left transition-all duration-200 ${
                  activeCategory === cat.id
                    ? "category-active"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </aside>

        {/* ── 工具网格 ───────────────────────────────── */}
        <section className="flex-1 min-w-0">
          {/* 加载中：骨架屏 */}
          {loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}

          {/* 错误状态 */}
          {!loading && error && (
            <div
              className="flex flex-col items-center justify-center py-24 rounded-2xl"
              style={{
                background: "rgba(239,68,68,0.05)",
                border: "1px solid rgba(239,68,68,0.2)",
              }}
            >
              <svg className="w-10 h-10 text-red-400 mb-3 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.999l-6.928-12c-.77-1.333-2.694-1.333-3.464 0L3.34 16.001C2.57 17.333 3.532 19 5.072 19z" />
              </svg>
              <p className="text-red-400 font-medium">{error}</p>
            </div>
          )}

          {/* 有数据 */}
          {!loading && !error && filteredTools.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTools.map((tool) => (
                <ToolCard key={tool.name} tool={tool} />
              ))}
            </div>
          )}

          {/* 空状态 */}
          {!loading && !error && filteredTools.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-slate-500">
              <svg className="w-12 h-12 mb-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <p className="text-base font-medium">No tools found</p>
              <p className="text-sm mt-1 text-slate-600">
                {searchQuery ? `No results for "${searchQuery}"` : "No tools in this category yet"}
              </p>
            </div>
          )}
        </section>
      </main>

      {/* ── 页脚 ──────────────────────────────────────── */}
      <footer
        className="relative z-10 text-center py-6 text-slate-600 text-sm"
        style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
      >
        © 2025 AI Toolbox · Curating the best AI tools for your workflow
      </footer>

      {/* ── Submit Tool 弹窗 ──────────────────────────── */}
      {showModal && (
        <SubmitModal
          onClose={() => setShowModal(false)}
          onSuccess={() => {
            setShowModal(false);
            fetchTools();
          }}
        />
      )}
    </div>
  );
}
