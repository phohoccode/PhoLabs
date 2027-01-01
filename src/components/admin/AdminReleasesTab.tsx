import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Link2,
  Pencil,
  Plus,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiInput } from '@/components/ui/UiInput';
import { UiSelect } from '@/components/ui/UiSelect';
import { UiDialog } from '@/components/ui/UiDialog';
import { UiSwitch } from '@/components/ui/UiControls';
import { api, ApiError } from '@/lib/api';
import type { Project, ReleaseChannel, ReleaseStatus, ReleaseWithProject } from '@/lib/types';
import { computeFileSha256, formatBytes, formatDate, releaseStatusMeta } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

const MULTIPART_THRESHOLD_BYTES = 90 * 1024 * 1024;
const MULTIPART_CHUNK_BYTES = 10 * 1024 * 1024;

const CHANNEL_OPTIONS = [
  { value: 'stable', label: 'stable' },
  { value: 'beta', label: 'beta' },
  { value: 'nightly', label: 'nightly' },
];

const STATUS_OPTIONS = [
  { value: 'live', label: 'Live (Publish ngay)' },
  { value: 'draft', label: 'Nháp (Draft)' },
  { value: 'plan', label: 'Sắp ra mắt (Plan)' },
];

export function AdminReleasesTab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [releases, setReleases] = useState<ReleaseWithProject[]>([]);
  const [loading, setLoading] = useState(true);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [projectId, setProjectId] = useState<string>('');
  const [version, setVersion] = useState('1.0.0');
  const [channel, setChannel] = useState<ReleaseChannel>('stable');
  const [status, setStatus] = useState<ReleaseStatus>('live');
  const [isLatest, setIsLatest] = useState(true);
  const [changelogMd, setChangelogMd] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [computedSha, setComputedSha] = useState('');
  const [hashing, setHashing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  const [editTarget, setEditTarget] = useState<ReleaseWithProject | null>(null);
  const [editVersion, setEditVersion] = useState('');
  const [editChannel, setEditChannel] = useState<ReleaseChannel>('stable');
  const [editStatus, setEditStatus] = useState<ReleaseStatus>('live');
  const [editChangelog, setEditChangelog] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [projRes, relRes] = await Promise.all([api.getAdminProjects(), api.getAdminReleases()]);
      setProjects(projRes.projects);
      setReleases(relRes.releases);
      if (projRes.projects.length > 0) {
        setProjectId((prev) => prev || String(projRes.projects[0].id));
      }
    } catch {
      showToast('Không thể tải danh sách releases.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFilePick = async (file: File | null) => {
    setSelectedFile(file);
    setComputedSha('');
    if (!file) return;
    setHashing(true);
    try {
      const sha = await computeFileSha256(file);
      setComputedSha(sha);
    } catch {
      showToast('Không thể tính SHA-256 trên trình duyệt.');
    } finally {
      setHashing(false);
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
      if (!selectedFile) {
        if (status === 'live') {
          showToast('Bản Live cần chọn tệp cài đặt, hoặc chuyển sang Nháp/Sắp ra mắt.');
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
        showToast(`Đã tạo bản ${status} v${version}`);
      } else if (selectedFile.size < MULTIPART_THRESHOLD_BYTES) {
        setUploadProgress('Đang tải tệp lên kho lưu trữ…');
        const fd = new FormData();
        fd.append('project_id', String(numericProjectId));
        fd.append('version', version.trim());
        fd.append('channel', channel);
        fd.append('status', status);
        fd.append('is_latest', isLatest ? 'true' : 'false');
        fd.append('changelog_md', changelogMd.trim());
        if (computedSha) fd.append('sha256', computedSha);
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
          setUploadProgress('Đang hoàn tất multipart upload…');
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
            sha256: computedSha,
            changelog_md: changelogMd.trim(),
          });
          showToast(`Đã hoàn tất upload v${version}!`);
        } catch (err) {
          await api.abortMultipartRelease(started.key, started.uploadId).catch(() => {});
          throw err;
        }
      }

      setUploadOpen(false);
      setSelectedFile(null);
      setComputedSha('');
      setChangelogMd('');
      await Promise.all([loadData(), refreshOverview()]);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Upload thất bại.');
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
          ? `Đã Publish ${r.project_name} v${r.version}`
          : `Đã chuyển ${r.project_name} v${r.version} về Nháp`
      );
      await Promise.all([loadData(), refreshOverview()]);
    } catch {
      showToast('Không thể cập nhật trạng thái.');
    }
  };

  const setLatest = async (r: ReleaseWithProject) => {
    try {
      await api.updateRelease(r.id, { is_latest: true });
      showToast(`Đã đặt ${r.project_name} v${r.version} làm Latest`);
      await loadData();
    } catch {
      showToast('Không thể cập nhật Latest.');
    }
  };

  const deleteRel = async (r: ReleaseWithProject) => {
    if (!window.confirm(`Xóa ${r.project_name} v${r.version} (kèm tệp cài đặt nếu có)?`)) return;
    try {
      await api.deleteRelease(r.id);
      showToast(`Đã xóa v${r.version} khỏi hệ thống`);
      await Promise.all([loadData(), refreshOverview()]);
    } catch {
      showToast('Xóa phiên bản thất bại.');
    }
  };

  const openEditModal = (r: ReleaseWithProject) => {
    setEditTarget(r);
    setEditVersion(r.version);
    setEditChannel(r.channel);
    setEditStatus(r.status);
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
    showToast('Đã copy link tải trực tiếp', link);
  };

  const copySha = (sha: string) => {
    navigator.clipboard?.writeText(sha).catch(() => {});
    showToast('Đã copy SHA-256', `${sha.slice(0, 18)}…`);
  };

  return (
    <div>
      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ap-border)]">
          <div>
            <h2 className="text-base font-bold">Bản phát hành &amp; Tệp cài đặt ({releases.length})</h2>
            <p className="text-[13px] mt-0.5 text-[var(--ap-muted)]">
              Tự động tính mã kiểm tra SHA-256 trên trình duyệt trước khi tải tệp lên.
            </p>
          </div>
          <UiButton variant="primary" size="md" icon={<Plus />} onClick={() => setUploadOpen(true)}>
            Upload bản mới
          </UiButton>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-[var(--ap-muted)]">Đang tải…</div>
          ) : releases.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--ap-muted)]">Chưa có bản phát hành nào.</div>
          ) : (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--ap-card)] text-[var(--ap-muted)] border-b border-[var(--ap-border)]">
                  <th className="py-3 px-5 font-semibold">Dự án</th>
                  <th className="py-3 px-4 font-semibold">Phiên bản</th>
                  <th className="py-3 px-4 font-semibold">Đường dẫn tệp</th>
                  <th className="py-3 px-4 font-semibold">Dung lượng / Tải</th>
                  <th className="py-3 px-4 font-semibold">Trạng thái</th>
                  <th className="py-3 px-5 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ap-border)]">
                {releases.map((r) => {
                  const st = releaseStatusMeta(r.status);
                  const isLive = r.status === 'live';
                  return (
                    <tr key={r.id}>
                      <td className="py-3.5 px-5 font-semibold whitespace-nowrap">{r.project_name}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono tabular">v{r.version}</span>
                          {r.is_latest === 1 ? (
                            <span
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white"
                              style={{ background: 'var(--ap-blue)' }}
                            >
                              Latest
                            </span>
                          ) : null}
                        </div>
                        <div className="text-[11px] mt-0.5 tabular text-[var(--ap-muted)]">
                          {formatDate(r.released_at)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono max-w-[220px]">
                        <div className="truncate text-[var(--ap-muted)]" title={r.r2_key}>
                          {r.r2_key || '— (chưa có tệp)'}
                        </div>
                        {r.sha256 ? (
                          <button
                            type="button"
                            onClick={() => copySha(r.sha256)}
                            className="inline-flex items-center gap-1 text-[11px] mt-0.5 underline cursor-pointer text-[var(--ap-muted)]"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            <span>{r.sha256.slice(0, 12)}…</span>
                          </button>
                        ) : null}
                      </td>
                      <td className="py-3.5 px-4 tabular whitespace-nowrap">
                        <div>{formatBytes(r.file_size_bytes)}</div>
                        <div className="text-[11px] text-[var(--ap-muted)]">
                          {r.download_count.toLocaleString('vi-VN')} lượt tải
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className="px-2.5 py-0.5 rounded-full font-semibold"
                          style={{ background: st.bg, color: st.color }}
                        >
                          {isLive ? 'Live' : r.status === 'draft' ? 'Nháp' : 'Plan'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <UiButton variant="soft" size="sm" onClick={() => togglePublish(r)}>
                            {isLive ? 'Chuyển nháp' : 'Publish'}
                          </UiButton>
                          {r.is_latest !== 1 ? (
                            <UiButton
                              variant="outline"
                              size="sm"
                              aria-label="Đặt Latest"
                              className="w-8 !px-0"
                              icon={<Star />}
                              onClick={() => setLatest(r)}
                            />
                          ) : null}
                          {isLive && r.r2_key ? (
                            <UiButton
                              variant="outline"
                              size="sm"
                              aria-label="Copy link tải"
                              className="w-8 !px-0"
                              icon={<Link2 />}
                              onClick={() => copyDownloadLink(r)}
                            />
                          ) : null}
                          <UiButton
                            variant="outline"
                            size="sm"
                            aria-label="Sửa changelog"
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
                            onClick={() => deleteRel(r)}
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

      {/* Upload Dialog */}
      <UiDialog
        open={uploadOpen}
        onOpenChange={(open) => {
          if (!uploading) setUploadOpen(open);
        }}
        title="Tải lên bản phát hành mới"
        description="Hỗ trợ kéo thả tệp và tự động tính SHA-256 trên trình duyệt."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <UiSelect
              label="Dự án"
              value={projectId}
              onValueChange={(v) => v && setProjectId(v)}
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

          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">
              Ghi chú phát hành (Markdown)
            </label>
            <textarea
              rows={3}
              value={changelogMd}
              onChange={(e) => setChangelogMd(e.target.value)}
              placeholder="- Cải thiện hiệu năng..."
              className="w-full px-3 py-2 rounded-xl outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] focus:border-[#0071E3]"
            />
          </div>

          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFilePick(f);
            }}
            className="block rounded-2xl p-5 text-center border border-dashed border-[var(--ap-border-strong)] bg-[var(--ap-card)] cursor-pointer"
          >
            <input
              type="file"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
            />
            <UploadCloud className="w-6 h-6 mx-auto mb-2 text-[var(--ap-blue)]" />
            {selectedFile ? (
              <div className="space-y-1">
                <div className="font-semibold">{selectedFile.name}</div>
                <div className="tabular text-[var(--ap-muted)]">
                  {formatBytes(selectedFile.size)}
                  {selectedFile.size >= MULTIPART_THRESHOLD_BYTES ? ' • Multipart Upload' : ''}
                </div>
                {hashing ? (
                  <div className="text-[var(--ap-blue)]">Đang tính SHA-256…</div>
                ) : computedSha ? (
                  <div
                    className="inline-flex items-center gap-1 font-mono text-[11px] px-2.5 py-0.5 rounded-full"
                    style={{ background: 'var(--ap-green-bg)', color: 'var(--ap-green)' }}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>SHA-256: {computedSha.slice(0, 18)}…</span>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="text-[var(--ap-muted)]">
                Kéo thả hoặc bấm để chọn tệp <code className="font-mono">.ipa / .zip / .dmg / .exe / .apk</code>
              </div>
            )}
          </label>

          <UiSwitch checked={isLatest} onChange={setIsLatest} label="Đặt làm bản mới nhất (Latest)" />

          {uploadProgress ? <div className="text-xs font-medium text-[var(--ap-blue)]">{uploadProgress}</div> : null}

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--ap-border)]">
            <UiButton type="button" variant="outline" size="md" disabled={uploading} onClick={() => setUploadOpen(false)}>
              Hủy
            </UiButton>
            <UiButton type="submit" variant="primary" size="md" disabled={uploading || hashing}>
              {uploading ? 'Đang tải lên…' : 'Upload & Lưu'}
            </UiButton>
          </div>
        </form>
      </UiDialog>

      {/* Edit Release Dialog */}
      <UiDialog
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        title={`Sửa ${editTarget?.project_name ?? ''} v${editTarget?.version ?? ''}`}
        description="Cập nhật số phiên bản, trạng thái và ghi chú phát hành."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={saveEditModal} className="space-y-4 text-sm">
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

          <div>
            <label className="block font-medium mb-1.5 text-[var(--ap-muted)]">Changelog (Markdown)</label>
            <textarea
              rows={4}
              value={editChangelog}
              onChange={(e) => setEditChangelog(e.target.value)}
              className="w-full px-3 py-2 rounded-xl outline-none border border-[var(--ap-border)] bg-[var(--ap-card)] text-[var(--ap-text)] focus:border-[#0071E3]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--ap-border)]">
            <UiButton type="button" variant="outline" size="md" onClick={() => setEditTarget(null)}>
              Hủy
            </UiButton>
            <UiButton type="submit" variant="primary" size="md" disabled={editSaving}>
              {editSaving ? 'Đang lưu…' : 'Lưu thay đổi'}
            </UiButton>
          </div>
        </form>
      </UiDialog>
    </div>
  );
}
