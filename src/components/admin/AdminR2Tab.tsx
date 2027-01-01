import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AlertTriangle, Folder, RefreshCw, Trash2 } from 'lucide-react';
import { UiButton } from '@/components/ui/UiButton';
import { UiAlertDialog } from '@/components/ui/UiDialog';
import { api } from '@/lib/api';
import type { R2ExplorerPayload } from '@/lib/types';
import { formatBytes, formatDate } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type { AdminOutletContext } from './AdminLayout';

export function AdminR2Tab() {
  const { refreshOverview } = useOutletContext<AdminOutletContext>();
  const { showToast } = useToast();
  const [data, setData] = useState<R2ExplorerPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [confirmKeys, setConfirmKeys] = useState<string[] | null>(null);

  const loadExplorer = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getR2Explorer();
      setData(res);
    } catch {
      showToast('Không thể quét danh sách tệp lưu trữ.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadExplorer();
  }, [loadExplorer]);

  const executeDelete = async () => {
    if (!confirmKeys || confirmKeys.length === 0) return;
    setCleaning(true);
    try {
      const res = await api.deleteR2Objects(confirmKeys);
      showToast(`Đã dọn ${res.deleted} tệp lưu trữ`);
      setConfirmKeys(null);
      await Promise.all([loadExplorer(), refreshOverview()]);
    } catch {
      showToast('Xóa tệp lưu trữ thất bại.');
    } finally {
      setCleaning(false);
    }
  };

  const orphanKeys = data?.objects.filter((o) => o.isOrphan).map((o) => o.key) ?? [];

  return (
    <div className="space-y-6">
      {data && data.folders.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {data.folders.map((folder) => (
            <div
              key={folder.prefix}
              className="rounded-xl p-3.5 border border-[var(--ap-border)] bg-[var(--ap-bg-alt)]"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold">
                  <Folder className="w-3.5 h-3.5 text-[var(--ap-blue)]" />
                  <span>{folder.prefix}</span>
                </span>
                {folder.orphanCount > 0 ? (
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' }}
                  >
                    {folder.orphanCount} không dùng
                  </span>
                ) : null}
              </div>
              <div className="text-base font-bold tabular">{formatBytes(folder.totalBytes)}</div>
              <div className="text-[11px] mt-0.5 tabular text-[var(--ap-muted)]">{folder.count} tệp</div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-bg)]">
        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ap-border)]">
          <div>
            <h2 className="text-base font-bold">
              Quản lý tệp lưu trữ ({data?.totalObjects ?? 0} tệp • {formatBytes(data?.totalBytes ?? 0)})
            </h2>
            <p className="text-[13px] mt-0.5 text-[var(--ap-muted)]">
              Quét đối chiếu trực tiếp toàn bộ tệp lưu trữ để phát hiện tệp không còn sử dụng.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <UiButton variant="outline" size="md" icon={<RefreshCw />} onClick={loadExplorer}>
              Quét lại
            </UiButton>
            {orphanKeys.length > 0 ? (
              <UiButton
                variant="danger"
                size="md"
                disabled={cleaning}
                icon={<AlertTriangle />}
                onClick={() => setConfirmKeys(orphanKeys)}
              >
                Dọn {orphanKeys.length} tệp không dùng ({formatBytes(data?.orphanBytes ?? 0)})
              </UiButton>
            ) : null}
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Đang quét danh sách tệp…</div>
          ) : !data || data.objects.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--ap-muted)]">Kho lưu trữ hiện đang trống.</div>
          ) : (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[var(--ap-card)] text-[var(--ap-muted)] border-b border-[var(--ap-border)]">
                  <th className="py-3 px-5 font-semibold">Đường dẫn tệp</th>
                  <th className="py-3 px-4 font-semibold">Dung lượng</th>
                  <th className="py-3 px-4 font-semibold">Ngày tải lên</th>
                  <th className="py-3 px-4 font-semibold">Trạng thái sử dụng</th>
                  <th className="py-3 px-5 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ap-border)]">
                {data.objects.map((obj) => (
                  <tr key={obj.key}>
                    <td className="py-3 px-5 font-mono">{obj.key}</td>
                    <td className="py-3 px-4 tabular">{formatBytes(obj.size)}</td>
                    <td className="py-3 px-4 tabular text-[var(--ap-muted)]">{formatDate(obj.uploaded)}</td>
                    <td className="py-3 px-4">
                      {obj.isOrphan ? (
                        <span
                          className="px-2.5 py-0.5 rounded-full font-semibold"
                          style={{ background: 'var(--ap-amber-bg)', color: 'var(--ap-amber)' }}
                        >
                          Không dùng
                        </span>
                      ) : (
                        <span
                          className="px-2.5 py-0.5 rounded-full font-semibold"
                          style={{ background: 'var(--ap-green-bg)', color: 'var(--ap-green)' }}
                        >
                          Đang dùng
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <UiButton
                        variant="danger"
                        size="sm"
                        disabled={cleaning}
                        aria-label={`Xóa ${obj.key}`}
                        className="w-8 !px-0"
                        icon={<Trash2 />}
                        onClick={() => setConfirmKeys([obj.key])}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <UiAlertDialog
        open={confirmKeys !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmKeys(null);
        }}
        title={`Xóa ${confirmKeys?.length ?? 0} tệp lưu trữ?`}
        description="Các tệp đã chọn sẽ bị xóa vĩnh viễn khỏi hệ thống và không thể khôi phục."
        confirmLabel={cleaning ? 'Đang xóa…' : 'Xác nhận xóa'}
        confirmDisabled={cleaning}
        onConfirm={executeDelete}
      />
    </div>
  );
}
