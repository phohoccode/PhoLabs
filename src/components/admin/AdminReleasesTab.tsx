import { useCallback, useEffect, useMemo, useState, type DragEvent, type FormEvent } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Github,
  Link2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiSelect } from '@/components/ui/UiSelect';
import { UiAlertDialog, UiDialog } from '@/components/ui/UiDialog';
import { UiSwitch } from '@/components/ui/UiControls';
import { api, ApiError } from '@/lib/api';
import type {
  GithubReleaseAsset,
  Project,
  ReleaseChannel,
  ReleaseStatus,
  ReleaseWithProject,
} from '@/lib/types';
import { formatBytes, formatDate, isLiveDownloadable, releaseStatusMeta } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

const MULTIPART_THRESHOLD_BYTES = 90 * 1024 * 1024;
const MULTIPART_CHUNK_BYTES = 10 * 1024 * 1024;

type ReleaseSourceMode = 'upload' | 'external';

const CHANNEL_OPTIONS = [
  { value: 'stable', label: 'Ổn định' },
  { value: 'beta', label: 'Thử nghiệm' },
  { value: 'nightly', label: 'Hàng ngày' },
];

const STATUS_OPTIONS = [
  { value: 'live', label: 'Phát hành ngay' },
  { value: 'draft', label: 'Nháp' },
  { value: 'plan', label: 'Sắp ra mắt' },
];

function isGithubRepoUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\/(?:www\.)?github\.com\/[^/\s]+\/[^/\s#?]+/i.test(url.trim());
}

function pickPreferredAsset(assets: GithubReleaseAsset[], platform?: string): GithubReleaseAsset | null {
  if (assets.length === 0) return null;
  const preferredExtByPlatform: Record<string, string[]> = {
    ios: ['.ipa', '.zip'],
    macos: ['.dmg', '.pkg', '.zip'],
    windows: ['.exe', '.msi', '.zip'],
    android: ['.apk', '.aab'],
  };
  const exts = (platform && preferredExtByPlatform[platform]) || [];
  for (const ext of exts) {
    const found = assets.find((a) => a.name.toLowerCase().endsWith(ext));
    if (found) return found;
  }
  return assets[0];
}

function externalSourceLabel(url?: string): string {
  if (!url) return '';
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (host.includes('github')) return 'GitHub';
    return host;
  } catch {
    return 'Liên kết ngoài';
  }
}

export function AdminReleasesTab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [projects, setProjects] = useState<Project[]>([]);
  const [releases, setReleases] = useState<ReleaseWithProject[]>([]);
  const [loading, setLoading] = useState(true);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [projectId, setProjectId] = useState<string>('');
  const [sourceMode, setSourceMode] = useState<ReleaseSourceMode>('upload');
  const [version, setVersion] = useState('1.0.0');
  const [channel, setChannel] = useState<ReleaseChannel>('stable');
  const [status, setStatus] = useState<ReleaseStatus>('live');
  const [isLatest, setIsLatest] = useState(true);
  const [changelogMd, setChangelogMd] = useState('');

  // Upload file state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);

  // External link & GitHub fetch state
  const [externalUrl, setExternalUrl] = useState('');
  const [externalFileName, setExternalFileName] = useState('');
  const [externalFileSize, setExternalFileSize] = useState<number>(0);
  const [fetchingGithub, setFetchingGithub] = useState(false);
  const [githubSyncedVersion, setGithubSyncedVersion] = useState<string | null>(null);
  const [githubAssets, setGithubAssets] = useState<GithubReleaseAsset[]>([]);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState<ReleaseWithProject | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit existing release state
  const [editTarget, setEditTarget] = useState<ReleaseWithProject | null>(null);
  const [editVersion, setEditVersion] = useState('');
  const [editChannel, setEditChannel] = useState<ReleaseChannel>('stable');
  const [editStatus, setEditStatus] = useState<ReleaseStatus>('live');
  const [editExternalUrl, setEditExternalUrl] = useState('');
  const [editFileName, setEditFileName] = useState('');
  const [editChangelog, setEditChangelog] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const selectedProject = useMemo(
    () => projects.find((p) => String(p.id) === projectId) ?? null,
    [projects, projectId]
  );

  const loadData = useCallback(async () => {
    try {
      const [projRes, relRes] = await Promise.all([api.getAdminProjects(), api.getAdminReleases()]);
      setProjects(projRes.projects);
      setReleases(relRes.releases);
      if (projRes.projects.length > 0) {
        setProjectId((prev) => prev || String(projRes.projects[0].id));
      }
    } catch {
      showToast('Không thể tải danh sách bản phát hành.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Support deep link from AdminProjectsTab: /admin/releases?project=2&new=1
  useEffect(() => {
    if (projects.length === 0) return;
    const qpProject = searchParams.get('project');
    const qpNew = searchParams.get('new');
    if (qpProject && projects.some((p) => String(p.id) === qpProject)) {
      setProjectId(qpProject);
    }
    if (qpNew === '1') {
      setUploadOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [projects, searchParams, setSearchParams]);

  const resetCreateForm = () => {
    setSelectedFile(null);
    setExternalUrl('');
    setExternalFileName('');
    setExternalFileSize(0);
    setGithubSyncedVersion(null);
    setGithubAssets([]);
    setChangelogMd('');
    setVersion('1.0.0');
    setChannel('stable');
    setStatus('live');
    setIsLatest(true);
  };

  const handleFetchGithubRelease = async () => {
    if (!selectedProject?.repo_url || !isGithubRepoUrl(selectedProject.repo_url)) {
      showToast('Dự án này chưa có liên kết GitHub hợp lệ.');
      return;
    }

    setFetchingGithub(true);
    try {
      const res = await api.fetchGithubLatestRelease(selectedProject.repo_url);
      const gh = res.release;
      setSourceMode('external');
      setVersion(gh.version || '1.0.0');
      setChannel(gh.prerelease ? 'beta' : 'stable');
      setStatus('live');
      if (gh.body) {
        setChangelogMd(gh.body);
      }
      setGithubSyncedVersion(gh.version || gh.tag_name || 'mới nhất');
      setGithubAssets(gh.assets);

      const bestAsset = pickPreferredAsset(gh.assets, selectedProject.platform);
      if (bestAsset) {
        setExternalUrl(bestAsset.download_url);
        setExternalFileName(bestAsset.name);
        setExternalFileSize(bestAsset.size);
        showToast(
          `Đã lấy v${gh.version} từ GitHub`,
          `Chọn sẵn tệp ${bestAsset.name} (${formatBytes(bestAsset.size)}).`
        );
      } else {
        setExternalUrl(gh.html_url);
        setExternalFileName(`${selectedProject.slug}-v${gh.version}`);
        setExternalFileSize(0);
        showToast(
          `Đã lấy v${gh.version} từ GitHub`,
          'Bản phát hành chưa có tệp đính kèm — đang dẫn tới trang phát hành GitHub.'
        );
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Không thể lấy thông tin từ GitHub.');
    } finally {
      setFetchingGithub(false);
    }
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericProjectId = Number(projectId);
    if (!numericProjectId) {
      showToast('Vui lòng chọn dự án.');
      return;
    }

    setUploading(true);
    setUploadProgress('');
    try {
      if (sourceMode === 'external') {
        const trimmedUrl = externalUrl.trim();
        if (status === 'live' && !/^https?:\/\//i.test(trimmedUrl)) {
          showToast('Vui lòng dán liên kết tải xuống hợp lệ (bắt đầu bằng https://).');
          setUploading(false);
          return;
        }
        await api.createPlanRelease({
          project_id: numericProjectId,
          version: version.trim(),
          channel,
          status,
          is_latest: isLatest,
          external_url: trimmedUrl,
          file_name: externalFileName.trim(),
          file_size_bytes: externalFileSize || 0,
          changelog_md: changelogMd.trim(),
        });
        showToast(`Đã lưu bản phát hành v${version} thành công!`);
      } else if (!selectedFile) {
        if (status === 'live') {
          showToast('Hãy chọn tệp tải lên, hoặc chuyển sang mục "Liên kết GitHub / Ngoài".');
          setUploading(false);
          return;
        }
        await api.createPlanRelease({
          project_id: numericProjectId,
          version: version.trim(),
          channel,
          status,
          is_latest: isLatest,
          changelog_md: changelogMd.trim(),
        });
        const statusLabel = status === 'draft' ? 'nháp' : 'sắp ra mắt';
        showToast(`Đã tạo bản ${statusLabel} v${version}`);
      } else if (selectedFile.size < MULTIPART_THRESHOLD_BYTES) {
        setUploadProgress('Đang tải tệp lên kho lưu trữ…');
        const fd = new FormData();
        fd.append('project_id', String(numericProjectId));
        fd.append('version', version.trim());
        fd.append('channel', channel);
        fd.append('status', status);
        fd.append('is_latest', isLatest ? 'true' : 'false');
        fd.append('changelog_md', changelogMd.trim());
        fd.append('file', selectedFile);
        await api.uploadReleaseDirect(fd);
        showToast(`Đã tải lên v${version} thành công!`);
      } else {
        const started = await api.startMultipartRelease({
          project_id: numericProjectId,
          file_name: selectedFile.name,
          content_type: selectedFile.type || 'application/octet-stream',
        });
        const totalParts = Math.ceil(selectedFile.size / MULTIPART_CHUNK_BYTES);
        const uploadedParts: { partNumber: number; etag: string }[] = [];
        try {
          for (let partNumber = 1; partNumber <= totalParts; partNumber++) {
            const start = (partNumber - 1) * MULTIPART_CHUNK_BYTES;
            const end = Math.min(selectedFile.size, start + MULTIPART_CHUNK_BYTES);
            const chunk = selectedFile.slice(start, end);
            setUploadProgress(`Đang tải phần ${partNumber}/${totalParts} lên kho lưu trữ…`);
            const partRes = await api.uploadMultipartPart(started.key, started.uploadId, partNumber, chunk);
            uploadedParts.push(partRes);
          }
          setUploadProgress('Đang hoàn tất tải lên…');
          await api.completeMultipartRelease({
            key: started.key,
            uploadId: started.uploadId,
            parts: uploadedParts,
            project_id: numericProjectId,
            version: version.trim(),
            channel,
            status,
            is_latest: isLatest,
            file_name: started.fileName,
            file_size_bytes: selectedFile.size,
            changelog_md: changelogMd.trim(),
          });
          showToast(`Đã hoàn tất tải lên v${version}!`);
        } catch (err) {
          await api.abortMultipartRelease(started.key, started.uploadId).catch(() => {});
          throw err;
        }
      }

      setUploadOpen(false);
      resetCreateForm();
      await Promise.all([loadData(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Lưu bản phát hành thất bại.');
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const togglePublish = async (r: ReleaseWithProject) => {
    const nextStatus: ReleaseStatus = r.status === 'live' ? 'draft' : 'live';
    try {
      await api.updateRelease(r.id, { status: nextStatus });
      showToast(
        nextStatus === 'live'
          ? `Đã phát hành ${r.project_name} v${r.version}`
          : `Đã chuyển ${r.project_name} v${r.version} về Nháp`
      );
      await Promise.all([loadData(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Không thể cập nhật trạng thái.');
    }
  };

  const setLatest = async (r: ReleaseWithProject) => {
    try {
      await api.updateRelease(r.id, { is_latest: true });
      showToast(`Đã đặt ${r.project_name} v${r.version} làm phiên bản mới nhất`);
      await loadData();
    } catch {
      showToast('Không thể cập nhật phiên bản mới nhất.');
    }
  };

  const confirmDeleteRel = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteRelease(deleteTarget.id);
      showToast(`Đã xóa ${deleteTarget.project_name} v${deleteTarget.version} khỏi hệ thống`);
      setDeleteTarget(null);
      await Promise.all([loadData(), refreshOverview()]);
    } catch {
      showToast('Xóa phiên bản thất bại.');
    } finally {
      setDeleting(false);
    }
  };

  const openEditModal = (r: ReleaseWithProject) => {
    setEditTarget(r);
    setEditVersion(r.version);
    setEditChannel(r.channel);
    setEditStatus(r.status);
    setEditExternalUrl(r.external_url || '');
    setEditFileName(r.file_name || '');
    setEditChangelog(r.changelog_md);
  };

  const saveEditModal = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setEditSaving(true);
    try {
      await api.updateRelease(editTarget.id, {
        version: editVersion.trim(),
        channel: editChannel,
        status: editStatus,
        external_url: editTarget.r2_key ? undefined : editExternalUrl.trim(),
        file_name: editTarget.r2_key ? undefined : editFileName.trim(),
        changelog_md: editChangelog.trim(),
      });
      showToast(`Đã cập nhật v${editVersion}`);
      setEditTarget(null);
      await Promise.all([loadData(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Cập nhật thất bại.');
    } finally {
      setEditSaving(false);
    }
  };

  const copyDownloadLink = (r: ReleaseWithProject) => {
    const link = `${window.location.origin}/api/download/${r.id}`;
    navigator.clipboard?.writeText(link).catch(() => {});
    showToast('Đã sao chép liên kết tải trực tiếp', link);
  };

  const handleFileDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDraggingFile(false);
    const f = e.dataTransfer.files?.[0];
    if (f) setSelectedFile(f);
  };

  return (
    <div>
      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ap-border)]">
          <div>
            <h2 className="text-base font-bold">Bản phát hành &amp; Nguồn tải ({releases.length})</h2>
            <p className="text-[13px] mt-0.5 text-[var(--ap-muted)]">
              Hỗ trợ tải tệp cài đặt trực tiếp lên PhoLabs hoặc gắn liên kết từ GitHub / nguồn ngoài.
            </p>
          </div>
          <UiButton
            variant="primary"
            size="md"
            icon={<Plus />}
            onClick={() => {
              resetCreateForm();
              setUploadOpen(true);
            }}
          >
            Thêm bản phát hành
          </UiButton>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Đang tải…</div>
          ) : releases.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Chưa có bản phát hành nào.</div>
          ) : (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--ap-card)] text-[var(--ap-muted)] border-b border-[var(--ap-border)]">
                  <th className="py-3 px-5 font-semibold">Ứng dụng</th>
                  <th className="py-3 px-4 font-semibold">Phiên bản</th>
                  <th className="py-3 px-4 font-semibold">Nguồn tải / Tệp cài đặt</th>
                  <th className="py-3 px-4 font-semibold">Dung lượng / Tải</th>
                  <th className="py-3 px-4 font-semibold">Trạng thái</th>
                  <th className="py-3 px-5 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ap-border)]">
                {releases.map((r) => {
                  const st = releaseStatusMeta(r.status);
                  const isLive = r.status === 'live';
                  const hasExt = Boolean(!r.r2_key && r.external_url);
                  const canDownload = isLiveDownloadable(r);
                  return (
                    <tr key={r.id} className="hover:bg-[var(--ap-bg-alt)] transition-colors">
                      <td className="py-3.5 px-5 font-semibold whitespace-nowrap">{r.project_name}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono tabular">v{r.version}</span>
                          {r.is_latest === 1 ? (
                            <span
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-white"
                              style={{ background: 'var(--ap-blue)' }}
                            >
                              Mới nhất
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs mt-0.5 tabular text-[var(--ap-muted)]">
                          {formatDate(r.released_at)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {hasExt ? (
                            <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]">
                              <ExternalLink className="w-3 h-3" />
                              {externalSourceLabel(r.external_url)}
                            </span>
                          ) : null}
                          <span
                            className="font-mono truncate text-[var(--ap-muted)]"
                            title={r.file_name || r.external_url || r.r2_key}
                          >
                            {r.file_name || r.external_url || r.r2_key || '— (chưa có tệp/liên kết)'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 tabular whitespace-nowrap">
                        <div>{formatBytes(r.file_size_bytes)}</div>
                        <div className="text-xs text-[var(--ap-muted)]">
                          {r.download_count.toLocaleString('vi-VN')} lượt tải
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                          style={{ background: st.bg, color: st.color }}
                        >
                          {isLive ? 'Sẵn sàng' : r.status === 'draft' ? 'Nháp' : 'Sắp ra mắt'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <UiButton variant="soft" size="sm" onClick={() => togglePublish(r)}>
                            {isLive ? 'Chuyển nháp' : 'Phát hành'}
                          </UiButton>
                          {r.is_latest !== 1 ? (
                            <UiButton
                              variant="outline"
                              size="sm"
                              aria-label="Đặt mới nhất"
                              className="w-8 !px-0"
                              icon={<Star />}
                              onClick={() => setLatest(r)}
                            />
                          ) : null}
                          {canDownload ? (
                            <UiButton
                              variant="outline"
                              size="sm"
                              aria-label="Sao chép liên kết tải"
                              className="w-8 !px-0"
                              icon={<Link2 />}
                              onClick={() => copyDownloadLink(r)}
                            />
                          ) : null}
                          <UiButton
                            variant="outline"
                            size="sm"
                            aria-label="Sửa bản phát hành"
                            className="w-8 !px-0"
                            icon={<Pencil />}
                            onClick={() => openEditModal(r)}
                          />
                          <UiButton
                            variant="danger"
                            size="sm"
                            aria-label="Xóa bản phát hành"
                            className="w-8 !px-0"
                            icon={<Trash2 />}
                            onClick={() => setDeleteTarget(r)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create / Upload Hybrid Release Dialog */}
      <UiDialog
        open={uploadOpen}
        onOpenChange={(open) => {
          if (!uploading) setUploadOpen(open);
        }}
        title="Thêm bản phát hành mới"
        description="Tải tệp cài đặt trực tiếp lên PhoLabs hoặc dán liên kết tải từ GitHub / nguồn ngoài."
        maxWidthClass="max-w-xl"
        footer={
          <>
            <UiButton
              type="button"
              variant="outline"
              size="md"
              disabled={uploading}
              onClick={() => setUploadOpen(false)}
            >
              Hủy
            </UiButton>
            <UiButton
              type="submit"
              form="admin-release-upload-form"
              variant="primary"
              size="md"
              disabled={uploading}
            >
              {uploading ? 'Đang lưu…' : sourceMode === 'upload' && selectedFile ? 'Tải lên & Lưu' : 'Lưu bản phát hành'}
            </UiButton>
          </>
        }
      >
        <form id="admin-release-upload-form" onSubmit={handleUploadSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <UiSelect
              label="Ứng dụng"
              value={projectId}
              onValueChange={(v) => {
                if (v) {
                  setProjectId(v);
                  setGithubSyncedVersion(null);
                  setGithubAssets([]);
                }
              }}
              options={projects.map((p) => ({ value: String(p.id), label: p.name }))}
            />
            <div>
              <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Phiên bản *</label>
              <UiInput
                required
                value={version}
                onValueChange={setVersion}
                placeholder="2.2.0"
                inputClassName="font-mono tabular"
              />
            </div>
          </div>

          {/* 1-Click GitHub Auto-Fetch Bar */}
          {selectedProject && isGithubRepoUrl(selectedProject.repo_url) ? (
            <div className="rounded-xl px-3.5 py-2.5 border border-[var(--ap-border)] bg-[var(--ap-bg-alt)] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Github className="w-4 h-4 shrink-0 text-[var(--ap-text)]" />
                <span className="text-xs text-[var(--ap-muted)] truncate">
                  Đồng bộ nhanh từ{' '}
                  <strong className="text-[var(--ap-text)]">
                    {selectedProject.repo_url.replace(/^https?:\/\/(www\.)?github\.com\//i, '')}
                  </strong>
                </span>
              </div>
              {githubSyncedVersion && !fetchingGithub ? (
                <div className="flex items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold"
                    style={{ background: 'var(--ap-green-bg)', color: 'var(--ap-green)' }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đã đồng bộ v{githubSyncedVersion}</span>
                  </span>
                  <UiButton
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={<RefreshCw />}
                    onClick={handleFetchGithubRelease}
                  >
                    Đồng bộ lại
                  </UiButton>
                </div>
              ) : (
                <UiButton
                  type="button"
                  variant="soft"
                  size="sm"
                  disabled={fetchingGithub}
                  icon={fetchingGithub ? <Loader2 className="animate-spin" /> : <Github />}
                  onClick={handleFetchGithubRelease}
                >
                  {fetchingGithub ? 'Đang lấy…' : 'Lấy bản mới nhất từ GitHub'}
                </UiButton>
              )}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <UiSelect
              label="Kênh"
              value={channel}
              onValueChange={(v) => v && setChannel(v as ReleaseChannel)}
              options={CHANNEL_OPTIONS}
            />
            <UiSelect
              label="Trạng thái"
              value={status}
              onValueChange={(v) => v && setStatus(v as ReleaseStatus)}
              options={STATUS_OPTIONS}
            />
          </div>

          {/* Hybrid Source Switcher */}
          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Nguồn tệp cài đặt</label>
            <div className="grid grid-cols-2 p-1 rounded-xl border border-[var(--ap-border)] bg-[var(--ap-card)] gap-1">
              <button
                type="button"
                onClick={() => setSourceMode('upload')}
                className={`h-9 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  sourceMode === 'upload'
                    ? 'bg-[var(--ap-card-strong)] text-[var(--ap-blue)] shadow-xs border border-[var(--ap-border)]'
                    : 'text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
                }`}
              >
                <UploadCloud className="w-4 h-4" />
                <span>Tải tệp lên PhoLabs</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('external')}
                className={`h-9 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  sourceMode === 'external'
                    ? 'bg-[var(--ap-card-strong)] text-[var(--ap-blue)] shadow-xs border border-[var(--ap-border)]'
                    : 'text-[var(--ap-muted)] hover:text-[var(--ap-text)]'
                }`}
              >
                <ExternalLink className="w-4 h-4" />
                <span>Liên kết GitHub / Ngoài</span>
              </button>
            </div>
          </div>

          {sourceMode === 'upload' ? (
            <label
              onDragEnter={(e) => {
                e.preventDefault();
                setDraggingFile(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!draggingFile) setDraggingFile(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                setDraggingFile(false);
              }}
              onDrop={handleFileDrop}
              className={`block rounded-2xl p-5 text-center border-2 border-dashed cursor-pointer transition-colors ${
                draggingFile
                  ? 'border-[var(--ap-blue)] bg-[var(--ap-blue-soft)]'
                  : 'border-[var(--ap-border-strong)] bg-[var(--ap-card)] hover:border-[var(--ap-blue)]'
              }`}
            >
              <input
                type="file"
                className="hidden"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
              <UploadCloud className="w-6 h-6 mx-auto mb-2 text-[var(--ap-blue)]" />
              {selectedFile ? (
                <div className="space-y-1">
                  <div className="font-semibold">{selectedFile.name}</div>
                  <div className="tabular text-xs text-[var(--ap-muted)]">
                    {formatBytes(selectedFile.size)}
                    {selectedFile.size >= MULTIPART_THRESHOLD_BYTES ? ' • Tải tệp dung lượng lớn' : ''}
                  </div>
                </div>
              ) : (
                <div className="text-[var(--ap-muted)] text-[13px]">
                  Kéo thả hoặc bấm để chọn tệp <code className="font-mono">.ipa / .zip / .dmg / .exe / .apk</code>
                </div>
              )}
            </label>
          ) : (
            <div className="space-y-3 rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-card)]">
              {githubAssets.length > 1 ? (
                <div>
                  <div className="text-xs font-semibold text-[var(--ap-muted)] mb-1.5">
                    Chọn tệp đính kèm từ GitHub ({githubAssets.length}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {githubAssets.map((asset) => {
                      const active = externalUrl === asset.download_url;
                      return (
                        <button
                          key={asset.download_url}
                          type="button"
                          onClick={() => {
                            setExternalUrl(asset.download_url);
                            setExternalFileName(asset.name);
                            setExternalFileSize(asset.size);
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                            active
                              ? 'border-[var(--ap-blue)] bg-[var(--ap-blue-soft)] text-[var(--ap-blue)]'
                              : 'border-[var(--ap-border)] bg-[var(--ap-bg)] text-[var(--ap-text)] hover:border-[var(--ap-border-strong)]'
                          }`}
                        >
                          {active ? <Check className="w-3.5 h-3.5" /> : null}
                          <span className="font-mono">{asset.name}</span>
                          <span className="text-[11px] opacity-75">({formatBytes(asset.size)})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div>
                <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                  Liên kết tải xuống *
                </label>
                <UiInput
                  required={status === 'live'}
                  value={externalUrl}
                  onValueChange={(val) => {
                    setExternalUrl(val);
                    if (!externalFileName && val.includes('/')) {
                      const inferred = decodeURIComponent(val.split('?')[0].split('/').pop() || '');
                      if (inferred && inferred.includes('.')) {
                        setExternalFileName(inferred);
                      }
                    }
                  }}
                  placeholder="https://github.com/phohoccode/ISwipeClean/releases/download/v1.0.0/ISwipeClean.ipa"
                />
              </div>

              <div>
                <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                  Tên tệp hiển thị (tùy chọn)
                </label>
                <UiInput
                  value={externalFileName}
                  onValueChange={setExternalFileName}
                  placeholder="ISwipeClean-v1.0.0.ipa"
                  inputClassName="font-mono"
                />
              </div>

              <p className="text-xs text-[var(--ap-muted)]">
                Mọi lượt bấm tải qua liên kết ngoài vẫn đi qua bộ đếm của PhoLabs để cập nhật chính xác bảng xếp hạng và thống kê.
              </p>
            </div>
          )}

          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
              Ghi chú phát hành
            </label>
            <textarea
              rows={3}
              value={changelogMd}
              onChange={(e) => setChangelogMd(e.target.value)}
              placeholder="- Cải thiện hiệu năng..."
              className="w-full px-3 py-2 rounded-xl outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] focus:border-[#0071E3]"
            />
          </div>

          <UiSwitch checked={isLatest} onChange={setIsLatest} label="Đặt làm bản mới nhất" />

          {uploadProgress ? <div className="text-xs font-medium text-[var(--ap-blue)]">{uploadProgress}</div> : null}
        </form>
      </UiDialog>

      {/* Edit Release Dialog */}
      <UiDialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        title={`Sửa ${editTarget?.project_name ?? ''} v${editTarget?.version ?? ''}`}
        description="Cập nhật số phiên bản, nguồn tải, trạng thái và ghi chú phát hành."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <UiButton type="button" variant="outline" size="md" onClick={() => setEditTarget(null)}>
              Hủy
            </UiButton>
            <UiButton type="submit" form="admin-release-edit-form" variant="primary" size="md" disabled={editSaving}>
              {editSaving ? 'Đang lưu…' : 'Lưu thay đổi'}
            </UiButton>
          </>
        }
      >
        <form id="admin-release-edit-form" onSubmit={saveEditModal} className="space-y-4 text-sm">
          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Phiên bản</label>
            <UiInput
              required
              value={editVersion}
              onValueChange={setEditVersion}
              inputClassName="font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <UiSelect
              label="Kênh"
              value={editChannel}
              onValueChange={(v) => v && setEditChannel(v as ReleaseChannel)}
              options={CHANNEL_OPTIONS}
            />
            <UiSelect
              label="Trạng thái"
              value={editStatus}
              onValueChange={(v) => v && setEditStatus(v as ReleaseStatus)}
              options={STATUS_OPTIONS}
            />
          </div>

          {editTarget && !editTarget.r2_key ? (
            <div className="space-y-3 rounded-xl p-3 border border-[var(--ap-border)] bg-[var(--ap-card)]">
              <div>
                <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                  Liên kết tải ngoài
                </label>
                <UiInput
                  value={editExternalUrl}
                  onValueChange={setEditExternalUrl}
                  placeholder="https://github.com/.../releases/download/..."
                />
              </div>
              <div>
                <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
                  Tên tệp hiển thị
                </label>
                <UiInput
                  value={editFileName}
                  onValueChange={setEditFileName}
                  placeholder="App-v1.0.0.ipa"
                  inputClassName="font-mono"
                />
              </div>
            </div>
          ) : null}

          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Ghi chú cập nhật</label>
            <textarea
              rows={4}
              value={editChangelog}
              onChange={(e) => setEditChangelog(e.target.value)}
              className="w-full px-3 py-2 rounded-xl outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] focus:border-[#0071E3]"
            />
          </div>
        </form>
      </UiDialog>

      {/* Delete Release Confirmation AlertDialog */}
      <UiAlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeleteTarget(null);
        }}
        title={`Xóa ${deleteTarget?.project_name ?? ''} v${deleteTarget?.version ?? ''}?`}
        description="Bản phát hành này (kèm tệp cài đặt đã tải lên nếu có) sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể hoàn tác."
        confirmLabel={deleting ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={deleting}
        onConfirm={confirmDeleteRel}
      />
    </div>
  );
}
