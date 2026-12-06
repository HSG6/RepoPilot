import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Clipboard, Download, FileCheck2, FileCode2, Scale, Terminal } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { MarkdownPreview } from "@/components/common/markdown-preview";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function download(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

const LICENSES = {
  MIT: "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.",
  Apache: "Licensed under the Apache License, Version 2.0 (the \"License\"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0\n\nUnless required by applicable law or agreed to in writing, software distributed under the License is distributed on an \"AS IS\" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.",
  BSD: "Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met: redistributions of source code must retain the above copyright notice; redistributions in binary form must reproduce the above copyright notice in the documentation and/or other materials provided with the distribution. THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS \"AS IS\" AND ANY EXPRESS OR IMPLIED WARRANTIES ARE DISCLAIMED.",
} as const;

export function ToolkitPage() {
  const { t } = useTranslation();
  const [markdown, setMarkdown] = useState("# Project title\n\nDescribe what this project does.\n\n## Installation\n\n```bash\nnpm install\n```\n\n## Usage\n\n- Add examples here");
  const [projectName, setProjectName] = useState("my-project");
  const [description, setDescription] = useState("A useful open-source project.");
  const [stack, setStack] = useState("TypeScript / React");
  const [license, setLicense] = useState<keyof typeof LICENSES>("MIT");
  const [version, setVersion] = useState("1.2.3");
  const [changelog, setChangelog] = useState("### Added\n- New feature\n\n### Fixed\n- Bug fix");
  const [copied, setCopied] = useState(false);

  const readme = useMemo(() => `# ${projectName}\n\n${description}\n\n## Technology\n\n${stack}\n\n## Installation\n\n\`\`\`bash\n# Add the project-specific installation command\n\`\`\`\n\n## Usage\n\nDocument the primary workflow and include a minimal working example.\n\n## Contributing\n\nContributions are welcome. Please read CONTRIBUTING.md and open an issue before substantial work.\n\n## License\n\nReleased under the ${license} License.`, [projectName, description, stack, license]);
  const gitignore = useMemo(() => {
    const common = "# Operating systems\n.DS_Store\nThumbs.db\n\n# Editors\n.vscode/\n.idea/\n\n# Environment\n.env\n.env.*\n!.env.example\n\n# Dependencies\nnode_modules/\n\n# Build output\ndist/\nbuild/\ncoverage/\n\n# Runtime\n*.db\n*.sqlite3\nlogs/";
    const extras = stack.includes("Python") ? "\n\n# Python\n__pycache__/\n*.py[cod]\n.venv/\n.pytest_cache/\n.ruff_cache/" : "";
    return common + extras;
  }, [stack]);
  const semantic = useMemo(() => {
    const match = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(version);
    if (!match) return { valid: false, message: "Use MAJOR.MINOR.PATCH with an optional prerelease suffix." };
    return { valid: true, major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), prerelease: match[4] ?? null, message: `Valid semantic version${match[4] ? ` with prerelease ${match[4]}` : ""}.` };
  }, [version]);
  const validation = [
    { name: "README.md", valid: markdown.trim().length > 30 },
    { name: "LICENSE", valid: Boolean(LICENSES[license]) },
    { name: "CONTRIBUTING.md", valid: stack.length > 0 },
    { name: ".gitignore", valid: gitignore.includes(".env") },
    { name: "SECURITY.md", valid: false },
    { name: "CI workflow", valid: false },
  ];

  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-7">
      <PageHeader title={t("toolkit.title")} description={t("toolkit.description")} />
      <Tabs defaultValue="markdown">
        <TabsList className="flex-wrap">
          <TabsTrigger value="markdown">{t("toolkit.markdown")}</TabsTrigger><TabsTrigger value="readme">{t("toolkit.readme")}</TabsTrigger><TabsTrigger value="gitignore">{t("toolkit.gitignore")}</TabsTrigger><TabsTrigger value="license">{t("toolkit.license")}</TabsTrigger><TabsTrigger value="templates">Templates</TabsTrigger><TabsTrigger value="changelog">{t("toolkit.changelog")}</TabsTrigger><TabsTrigger value="semver">{t("toolkit.semver")}</TabsTrigger><TabsTrigger value="git">{t("toolkit.gitCommands")}</TabsTrigger><TabsTrigger value="validator">{t("toolkit.validator")}</TabsTrigger>
        </TabsList>
        <TabsContent value="markdown"><div className="grid gap-4 lg:grid-cols-2"><Card className="surface overflow-hidden"><div className="border-b border-border p-4"><h2 className="font-semibold">{t("toolkit.editor")}</h2></div><Textarea value={markdown} onChange={(event) => setMarkdown(event.target.value)} className="min-h-[520px] rounded-none border-0 shadow-none focus-visible:ring-0" /></Card><Card className="surface overflow-hidden"><div className="border-b border-border p-4"><h2 className="font-semibold">{t("toolkit.preview")}</h2></div><div className="min-h-[520px] p-6"><MarkdownPreview content={markdown} /></div></Card></div></TabsContent>
        <TabsContent value="readme"><Card className="surface p-6"><div className="grid gap-4 md:grid-cols-3"><label className="text-sm font-medium">{t("toolkit.projectName")}<Input value={projectName} onChange={(event) => setProjectName(event.target.value)} className="mt-2" /></label><label className="text-sm font-medium">{t("toolkit.projectDescription")}<Input value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2" /></label><label className="text-sm font-medium">{t("toolkit.stack")}<Input value={stack} onChange={(event) => setStack(event.target.value)} className="mt-2" /></label></div><pre className="mt-6 max-h-[440px] overflow-auto rounded-xl bg-[#17231D] p-5 text-xs leading-6 text-white/80">{readme}</pre><Button className="mt-4" onClick={() => download("README.md", readme)}><Download />{t("common.download")}</Button></Card></TabsContent>
        <TabsContent value="gitignore"><Card className="surface p-6"><label className="block max-w-sm text-sm font-medium">{t("toolkit.stack")}<Select value={stack} onChange={(event) => setStack(event.target.value)} className="mt-2"><option>TypeScript / React</option><option>Python / FastAPI</option><option>Node.js</option><option>Python</option></Select></label><pre className="mt-6 max-h-[440px] overflow-auto rounded-xl bg-[#17231D] p-5 text-xs leading-6 text-white/80">{gitignore}</pre><Button className="mt-4" onClick={() => download(".gitignore", gitignore)}><Download />{t("common.download")}</Button></Card></TabsContent>
        <TabsContent value="license"><Card className="surface p-6"><Select value={license} onChange={(event) => setLicense(event.target.value as keyof typeof LICENSES)}><option value="MIT">MIT</option><option value="Apache">Apache 2.0</option><option value="BSD">BSD 3-Clause</option></Select><p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Scale className="size-4 text-primary" />Review the full official license text before distribution.</p><pre className="mt-5 max-h-[420px] overflow-auto rounded-xl bg-muted p-5 text-xs leading-6">{LICENSES[license]}</pre><Button className="mt-4" onClick={() => download("LICENSE", LICENSES[license])}><Download />{t("common.download")}</Button></Card></TabsContent>
        <TabsContent value="templates"><div className="grid gap-5 lg:grid-cols-2">{[{ title: t("toolkit.issueTemplate"), file: ".github/ISSUE_TEMPLATE/bug_report.yml", content: "name: Bug report\ndescription: Report a reproducible problem\ntitle: \"[Bug]: \"\nlabels: [\"bug\"]\nbody:\n  - type: markdown\n    attributes:\n      value: Thanks for helping us improve the project.\n  - type: textarea\n    id: description\n    attributes:\n      label: Description\n    validations:\n      required: true\n  - type: input\n    id: version\n    attributes:\n      label: Project version\n    validations:\n      required: true\n  - type: textarea\n    id: reproduction\n    attributes:\n      label: Reproduction steps\n    validations:\n      required: true" }, { title: t("toolkit.prTemplate"), file: ".github/pull_request_template.md", content: "## Summary\n\nDescribe the change and why it is needed.\n\n## Changes\n\n- \n\n## Testing\n\n- [ ] Tests added or updated\n- [ ] Relevant checks pass\n\n## Risk and rollback\n\nDescribe any risk and how to revert the change." }].map((item) => <Card key={item.file} className="surface p-5"><h3 className="font-semibold">{item.title}</h3><p className="mt-1 text-xs text-muted-foreground">{item.file}</p><pre className="mt-4 max-h-80 overflow-auto rounded-xl bg-muted p-4 text-xs leading-5">{item.content}</pre><div className="mt-4 flex gap-2"><Button size="sm" onClick={() => download(item.file.split("/").pop() || "template", item.content)}><Download />{t("common.download")}</Button><Button size="sm" variant="outline" onClick={() => void copy(item.content)}>{copied ? <Check /> : <Clipboard />}{copied ? t("common.copied") : t("common.copy")}</Button></div></Card>)}</div></TabsContent>
        <TabsContent value="changelog"><Card className="surface p-6"><label className="block text-sm font-medium">Release version<Input value={version} onChange={(event) => setVersion(event.target.value)} className="mt-2 max-w-xs" /></label><label className="mt-5 block text-sm font-medium">Changes<Textarea value={changelog} onChange={(event) => setChangelog(event.target.value)} className="mt-2 min-h-64" /></label><div className="mt-4"><Button onClick={() => download("CHANGELOG.md", `# Changelog\n\n## ${version}\n\n${changelog}\n`)}><Download />{t("common.download")}</Button></div></Card></TabsContent>
        <TabsContent value="semver"><Card className="surface p-6"><label className="block text-sm font-medium">Semantic version<Input value={version} onChange={(event) => setVersion(event.target.value)} className="mt-2 max-w-sm" /></label><div className={`mt-5 rounded-xl border p-4 ${semantic.valid ? "border-success/30 bg-success/5" : "border-destructive/30 bg-destructive/5"}`}><p className="text-sm font-semibold">{semantic.valid ? "Valid version" : "Invalid version"}</p><p className="mt-1 text-sm text-muted-foreground">{semantic.message}</p></div></Card></TabsContent>
        <TabsContent value="git"><div className="grid gap-4 md:grid-cols-2">{[{ title: "Initialize", command: "git init" }, { title: "Clone", command: "git clone https://github.com/owner/repository.git" }, { title: "Stage changes", command: "git add ." }, { title: "Commit", command: 'git commit -m "Describe the change"' }, { title: "Create branch", command: "git switch -c feature/branch-name" }, { title: "Push branch", command: "git push -u origin feature/branch-name" }, { title: "Inspect status", command: "git status --short" }, { title: "Show history", command: "git log --oneline --decorate -10" }].map((item) => <Card key={item.title} className="surface p-5"><div className="flex items-center gap-2"><Terminal className="size-4 text-primary" /><h3 className="font-semibold">{item.title}</h3></div><code className="mt-4 block rounded-lg bg-muted p-3 text-xs">{item.command}</code></Card>)}</div></TabsContent>
        <TabsContent value="validator"><Card className="surface p-6"><div className="flex items-center gap-3"><FileCheck2 className="size-5 text-primary" /><h2 className="font-semibold">Repository configuration checklist</h2></div><div className="mt-5 divide-y divide-border border-y border-border">{validation.map((item) => <div key={item.name} className="flex items-center gap-3 py-3"><span className={`grid size-6 place-items-center rounded-full ${item.valid ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{item.valid ? <Check className="size-3.5" /> : <FileCode2 className="size-3.5" />}</span><span className="flex-1 text-sm">{item.name}</span><Badge variant={item.valid ? "success" : "warning"}>{item.valid ? "Found" : "Missing"}</Badge></div>)}</div><p className="mt-4 text-xs leading-5 text-muted-foreground">This local validator checks the generated configuration shown in this toolkit. It does not inspect a remote repository.</p></Card></TabsContent>
      </Tabs>
    </div>
  );
}
