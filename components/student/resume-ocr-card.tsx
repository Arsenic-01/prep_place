"use client";

import { useState } from "react";
import {
  FileUp,
  ScanText,
  CheckCircle2,
  Loader2,
  Sparkles,
  FileText,
  FolderGit2,
  Code2,
  ClipboardPaste,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";

import { saveResumeOcrAndSkills } from "@/actions/profile.actions";
import {
  parseResumeText,
  reconstructLinesFromPdfItems,
  type ParsedProject,
  type ParsedSkill,
} from "@/lib/resume-parser";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type MasterSkill = {
  id: number;
  name: string;
  category: string | null;
};

type ResumeRecord = {
  id: number;
  fileName: string;
  fileType: string;
  ocrStatus: string;
  ocrRawText: string | null;
  uploadedAt: Date;
};

export function ResumeOcrCard({
  masterSkills,
  latestResume,
}: {
  masterSkills: MasterSkill[];
  latestResume: ResumeRecord | null;
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState<"pdf" | "image">("pdf");
  const [pastedText, setPastedText] = useState("");
  const [extractedText, setExtractedText] = useState("");

  const [detectedSkills, setDetectedSkills] = useState<ParsedSkill[]>([]);
  const [selectedSkillNames, setSelectedSkillNames] = useState<Set<string>>(
    new Set(),
  );

  const [detectedProjects, setDetectedProjects] = useState<ParsedProject[]>([]);
  const [selectedProjectIdx, setSelectedProjectIdx] = useState<Set<number>>(
    new Set(),
  );
  const [tenthPctHint, setTenthPctHint] = useState<string | undefined>();

  function applyParsedResults(rawText: string, sourceFile: string, type: "pdf" | "image") {
    const parsed = parseResumeText(rawText, masterSkills);
    setFileName(sourceFile);
    setFileType(type);
    setExtractedText(rawText);
    setDetectedSkills(parsed.skills);
    setSelectedSkillNames(new Set(parsed.skills.map((s) => s.name)));
    setDetectedProjects(parsed.projects);
    setSelectedProjectIdx(new Set(parsed.projects.map((_, i) => i)));
    setTenthPctHint(parsed.tenthPctHint);

    toast.success(
      `Extracted ${parsed.skills.length} skill(s) and ${parsed.projects.length} project(s)!`,
    );
  }

  async function runOcrOnFile(file: File) {
    setIsProcessing(true);
    setStatusText("Reading file...");
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    try {
      let text = "";

      if (isPdf) {
        setStatusText("Extracting structured text from PDF...");
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const pageTexts: string[] = [];

        const maxPages = Math.min(pdf.numPages, 5);
        for (let i = 1; i <= maxPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const reconstructed = reconstructLinesFromPdfItems(content.items);
          if (reconstructed) pageTexts.push(reconstructed);
        }

        text = pageTexts.join("\n\n").trim();

        // Fallback to Tesseract OCR if PDF is scanned (little/no embedded text)
        if (text.length < 30) {
          setStatusText("Scanned PDF detected — running OCR...");
          const { createWorker } = await import("tesseract.js");
          const worker = await createWorker("eng");
          const ocrPages: string[] = [];

          const ocrLimit = Math.min(pdf.numPages, 2);
          for (let i = 1; i <= ocrLimit; i++) {
            setStatusText(`Running OCR on page ${i} of ${ocrLimit}...`);
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 2 });
            const canvas = document.createElement("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              await page.render({ canvasContext: ctx, viewport, canvas }).promise;
              const {
                data: { text: pageOcr },
              } = await worker.recognize(canvas);
              ocrPages.push(pageOcr);
            }
          }
          await worker.terminate();
          text = ocrPages.join("\n\n").trim();
        }
      } else {
        setStatusText("Running OCR on resume image...");
        const { createWorker } = await import("tesseract.js");
        const worker = await createWorker("eng");
        const {
          data: { text: imageText },
        } = await worker.recognize(file);
        await worker.terminate();
        text = imageText.trim();
      }

      if (!text) {
        toast.error("Could not extract readable text from this file.");
        return;
      }

      applyParsedResults(text, file.name, isPdf ? "pdf" : "image");
    } catch (error) {
      console.error("OCR Error:", error);
      toast.error("Failed to run OCR on resume. Try a clearer PDF or image.");
    } finally {
      setIsProcessing(false);
      setStatusText("");
    }
  }

  function handleParsePasted() {
    if (pastedText.trim().length < 20) {
      toast.error("Please paste your resume OCR text first.");
      return;
    }
    applyParsedResults(pastedText.trim(), "pasted-resume.txt", "pdf");
  }

  function toggleSkill(skillName: string) {
    setSelectedSkillNames((prev) => {
      const next = new Set(prev);
      if (next.has(skillName)) next.delete(skillName);
      else next.add(skillName);
      return next;
    });
  }

  function toggleProject(idx: number) {
    setSelectedProjectIdx((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  async function handleSaveOcr() {
    if (!fileName || !extractedText) return;
    setIsSaving(true);
    try {
      const chosenSkills = detectedSkills.filter((s) =>
        selectedSkillNames.has(s.name),
      );
      const chosenProjects = detectedProjects
        .filter((_, i) => selectedProjectIdx.has(i))
        .map((p) => ({
          title: p.title,
          description: p.description,
          skills: p.skills,
        }));

      const res = await saveResumeOcrAndSkills({
        fileName,
        fileType,
        ocrRawText: extractedText,
        detectedSkills: chosenSkills,
        detectedProjects: chosenProjects,
      });

      if (res.success) {
        toast.success(
          `Saved! Added ${res.addedCount ?? 0} skill(s) & ${res.addedProjectsCount ?? 0} project(s).`,
        );
        setExtractedText("");
        setDetectedSkills([]);
        setSelectedSkillNames(new Set());
        setDetectedProjects([]);
        setSelectedProjectIdx(new Set());
        setFileName("");
        setPastedText("");
        setTenthPctHint(undefined);
      } else {
        toast.error(res.error || "Failed to save resume.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  // Group skills by category for crisp preview
  const skillsByCategory = detectedSkills.reduce<Record<string, ParsedSkill[]>>(
    (acc, sk) => {
      const cat = sk.category || "General";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(sk);
      return acc;
    },
    {},
  );

  return (
    <Card className="surface-elevated rounded-2xl w-full">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ScanText className="size-4.5" />
              </span>
              Resume OCR — Skills &amp; Projects Auto-Import
            </CardTitle>
            <CardDescription>
              Upload a PDF or image resume, or paste OCR text. We automatically
              extract categorized skills, projects, descriptions &amp; tech tags.
            </CardDescription>
          </div>
          {latestResume && (
            <Badge
              variant="secondary"
              className="w-fit flex items-center gap-1.5 px-3 py-1 rounded-full"
            >
              <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="truncate max-w-[180px]">{latestResume.fileName}</span>
            </Badge>
          )}
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-6 space-y-6">
        <Tabs defaultValue="upload">
          <TabsList>
            <TabsTrigger value="upload">
              <FileUp className="size-4" />
              Upload PDF / Image
            </TabsTrigger>
            <TabsTrigger value="paste">
              <ClipboardPaste className="size-4" />
              Paste OCR Text
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload">
            <label className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-muted/20 p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/[0.03] transition-all">
              <input
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp"
                className="hidden"
                disabled={isProcessing || isSaving}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) runOcrOnFile(file);
                  e.target.value = "";
                }}
              />
              {isProcessing ? (
                <>
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3">
                    <Loader2 className="size-6 animate-spin" />
                  </div>
                  <p className="text-sm font-semibold">{statusText}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Preserving lines for accurate project &amp; skill parsing...
                  </p>
                </>
              ) : (
                <>
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-3 transition-transform group-hover:scale-105">
                    <FileUp className="size-6" />
                  </div>
                  <p className="text-sm font-semibold">
                    Drop your resume here or click to browse
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Supports text PDFs, scanned PDFs, PNG, JPG &amp; WebP
                  </p>
                </>
              )}
            </label>
          </TabsContent>

          <TabsContent value="paste" className="space-y-3">
            <Textarea
              rows={7}
              placeholder="Paste raw OCR text from your resume (including Technical Skills & Key Projects sections)..."
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              className="font-mono text-xs rounded-xl"
            />
            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleParsePasted}
                disabled={isProcessing || !pastedText.trim()}
                className="gap-2"
              >
                <Sparkles className="size-4" />
                Extract Skills &amp; Projects
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {extractedText && (
          <div className="space-y-6 rounded-2xl border border-primary/20 bg-primary/[0.02] p-5">
            {/* Summary Strip */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-primary text-primary-foreground gap-1">
                  <Sparkles className="size-3" /> OCR Parsed
                </Badge>
                <span className="text-sm font-semibold">
                  {selectedSkillNames.size}/{detectedSkills.length} Skills
                </span>
                <span className="text-muted-foreground">·</span>
                <span className="text-sm font-semibold">
                  {selectedProjectIdx.size}/{detectedProjects.length} Projects
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setExtractedText("");
                  setDetectedSkills([]);
                  setDetectedProjects([]);
                }}
              >
                Clear
              </Button>
            </div>

            {tenthPctHint && (
              <Alert variant="info">
                <Sparkles className="size-4" />
                <AlertTitle>Education Hint Detected</AlertTitle>
                <AlertDescription>
                  Detected Class 10th score: <strong>{tenthPctHint}%</strong> —
                  verify it in your Academic Profile tab.
                </AlertDescription>
              </Alert>
            )}

            {/* DETECTED SKILLS GROUPED BY CATEGORY */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <Code2 className="size-4 text-primary" />
                  Detected Skills
                </h4>
                <span className="text-xs text-muted-foreground">
                  Click any badge to include/exclude
                </span>
              </div>

              {detectedSkills.length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(skillsByCategory).map(([category, items]) => (
                    <div key={category} className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {category}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((sk) => {
                          const active = selectedSkillNames.has(sk.name);
                          return (
                            <button
                              key={sk.name}
                              type="button"
                              onClick={() => toggleSkill(sk.name)}
                              className={`rounded-full px-3 py-1 text-xs font-medium border transition-all cursor-pointer ${
                                active
                                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                                  : "bg-background text-muted-foreground border-border hover:bg-muted"
                              }`}
                            >
                              {sk.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No known skills matched automatically. You can still save and
                  add skills manually.
                </p>
              )}
            </div>

            <Separator />

            {/* DETECTED PROJECTS */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold flex items-center gap-2">
                  <FolderGit2 className="size-4 text-primary" />
                  Detected Projects ({selectedProjectIdx.size} selected)
                </h4>
                <span className="text-xs text-muted-foreground">
                  Auto-linked to project_skill M:N table
                </span>
              </div>

              {detectedProjects.length > 0 ? (
                <div className="grid gap-3">
                  {detectedProjects.map((proj, idx) => {
                    const active = selectedProjectIdx.has(idx);
                    return (
                      <div
                        key={`${proj.title}-${idx}`}
                        onClick={() => toggleProject(idx)}
                        className={`rounded-xl border p-4 cursor-pointer transition-all space-y-2 ${
                          active
                            ? "bg-card border-primary/50 ring-1 ring-primary/20 shadow-xs"
                            : "bg-muted/30 border-border opacity-60 hover:opacity-85"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-0.5">
                            <p className="font-semibold text-sm leading-snug">
                              {proj.title}
                            </p>
                            {proj.timeframe && (
                              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                                <Calendar className="size-3" /> {proj.timeframe}
                              </p>
                            )}
                          </div>
                          <Badge
                            variant={active ? "default" : "outline"}
                            className="shrink-0"
                          >
                            {active ? "Selected" : "Skipped"}
                          </Badge>
                        </div>

                        {proj.description && (
                          <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed">
                            {proj.description}
                          </p>
                        )}

                        {proj.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {proj.skills.map((s) => (
                              <Badge
                                key={s}
                                variant="secondary"
                                className="text-[10px] px-2 py-0"
                              >
                                {s}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No project headings detected under a Projects section. You can
                  add projects manually under Skills &amp; Projects.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <FileText className="size-3.5" /> Raw OCR Preview
              </p>
              <pre className="max-h-32 overflow-y-auto rounded-xl border bg-background p-3 text-[11px] font-mono whitespace-pre-wrap text-muted-foreground">
                {extractedText.slice(0, 1400)}
                {extractedText.length > 1400 ? "..." : ""}
              </pre>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={handleSaveOcr}
                disabled={isSaving}
                size="lg"
                className="gap-2 rounded-xl font-semibold"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Importing...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    Import {selectedSkillNames.size} Skills &amp;{" "}
                    {selectedProjectIdx.size} Projects
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
