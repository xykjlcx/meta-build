import {
  type ExamVo,
  fileApi,
  getGetExamQueryKey,
  useDeleteExamById,
  useGetExam,
  usePostExam,
  usePutExamById,
} from '@mb/api-sdk';
import { useCurrentUser } from '@mb/app-shell';
import { NxTable, PageHeader } from '@mb/ui-patterns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mb/ui-primitives';
import { useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { FileText, MoreHorizontal, Plus, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

const PAGE_SIZE = 10;
const PDF_MAX_MB = 10;

interface ExamFormState {
  name: string;
  description: string;
  status: string;
  fileId: number | null;
  fileName: string | null;
}

const EMPTY_FORM: ExamFormState = {
  name: '',
  description: '',
  status: '0',
  fileId: null,
  fileName: null,
};

function buildFormState(exam?: ExamVo | null): ExamFormState {
  if (!exam) {
    return EMPTY_FORM;
  }
  return {
    name: exam.name ?? '',
    description: exam.description ?? '',
    status: String(exam.status ?? 0),
    fileId: exam.fileId ?? null,
    fileName: exam.fileName ?? null,
  };
}

function ExamStatusBadge({
  status,
  t,
}: { status: number; t: ReturnType<typeof useTranslation>['t'] }) {
  if (status === 1) {
    return <Badge variant="default">{t('status.published')}</Badge>;
  }
  if (status === 2) {
    return <Badge variant="outline">{t('status.archived')}</Badge>;
  }
  return <Badge variant="secondary">{t('status.draft')}</Badge>;
}

function formatDateTime(value?: string): string {
  if (!value) {
    return '-';
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleString();
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: 基线页集中承载列表 + 创建/编辑/删除/查看四动作
export function ExamPage() {
  const { t } = useTranslation('exam');
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();

  const [page, setPage] = useState(1);
  const [editingExam, setEditingExam] = useState<ExamVo | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formState, setFormState] = useState<ExamFormState>(EMPTY_FORM);
  const [nameError, setNameError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingExam, setDeletingExam] = useState<ExamVo | null>(null);

  // PDF 在线查看（fetch blob → objectURL → iframe）
  const [viewingExam, setViewingExam] = useState<ExamVo | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const examsQuery = useGetExam({ page, size: PAGE_SIZE });
  const createMutation = usePostExam();
  const updateMutation = usePutExamById();
  const deleteMutation = useDeleteExamById();

  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: getGetExamQueryKey() }),
    [queryClient],
  );

  const openCreate = useCallback(() => {
    setEditingExam(null);
    setNameError(null);
    setFormState(EMPTY_FORM);
    setFormOpen(true);
  }, []);

  const openEdit = useCallback((exam: ExamVo) => {
    setEditingExam(exam);
    setNameError(null);
    setFormState(buildFormState(exam));
    setFormOpen(true);
  }, []);

  const handlePickPdf = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error(t('upload.onlyPdf'));
      return;
    }
    if (file.size > PDF_MAX_MB * 1024 * 1024) {
      toast.error(t('upload.tooLarge', { max: PDF_MAX_MB }));
      return;
    }
    setUploading(true);
    try {
      const uploaded = await fileApi.upload(file);
      if (!uploaded.id) {
        toast.error(t('message.uploadFailed'));
        return;
      }
      setFormState((prev) => ({
        ...prev,
        fileId: uploaded.id ?? null,
        fileName: uploaded.originalName ?? file.name,
      }));
      toast.success(t('message.uploaded'));
    } catch {
      toast.error(t('message.uploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  const submitForm = async () => {
    if (formState.name.trim().length < 1) {
      setNameError(t('validation.name'));
      return;
    }
    try {
      if (editingExam?.id != null) {
        await updateMutation.mutateAsync({
          id: editingExam.id,
          data: {
            name: formState.name.trim(),
            description: formState.description || undefined,
            fileId: formState.fileId ?? undefined,
            status: Number(formState.status),
            version: editingExam.version ?? 0,
          },
        });
        toast.success(t('message.updated'));
      } else {
        await createMutation.mutateAsync({
          data: {
            name: formState.name.trim(),
            description: formState.description || undefined,
            fileId: formState.fileId ?? undefined,
          },
        });
        toast.success(t('message.created'));
      }
      await invalidate();
      setFormOpen(false);
    } catch {
      toast.error(t('message.actionFailed'));
    }
  };

  const submitDelete = async () => {
    if (deletingExam?.id == null) {
      return;
    }
    try {
      await deleteMutation.mutateAsync({ id: deletingExam.id });
      toast.success(t('message.deleted'));
      await invalidate();
      setDeletingExam(null);
    } catch {
      toast.error(t('message.actionFailed'));
    }
  };

  const openView = useCallback(async (exam: ExamVo) => {
    if (exam.fileId == null) {
      return;
    }
    setViewingExam(exam);
    setViewError(false);
    setViewLoading(true);
    setPdfUrl(null);
    try {
      const blob = await fileApi.view(exam.fileId);
      setPdfUrl(URL.createObjectURL(blob));
    } catch {
      setViewError(true);
    } finally {
      setViewLoading(false);
    }
  }, []);

  const closeView = useCallback(() => {
    setViewingExam(null);
    setPdfUrl((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
    setViewError(false);
  }, []);

  // 卸载时释放 objectURL，防内存泄漏
  useEffect(
    () => () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    },
    [pdfUrl],
  );

  const columns = useMemo<ColumnDef<ExamVo>[]>(
    () => [
      { accessorKey: 'name', header: t('field.name') },
      {
        accessorKey: 'description',
        header: t('field.description'),
        cell: ({ row }) => row.original.description ?? '-',
      },
      {
        accessorKey: 'status',
        header: t('field.status'),
        cell: ({ row }) => <ExamStatusBadge status={row.original.status ?? 0} t={t} />,
      },
      {
        id: 'file',
        header: t('field.file'),
        cell: ({ row }) =>
          row.original.fileId != null ? (
            <span className="inline-flex items-center gap-1 text-sm">
              <FileText className="size-4 text-muted-foreground" />
              {row.original.fileName ?? '-'}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">{t('noFile')}</span>
          ),
      },
      {
        accessorKey: 'createdByName',
        header: t('field.createdBy'),
        cell: ({ row }) => row.original.createdByName ?? '-',
      },
      {
        accessorKey: 'updatedAt',
        header: t('field.updatedAt'),
        cell: ({ row }) => formatDateTime(row.original.updatedAt),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const exam = row.original;
          const canView = exam.fileId != null && currentUser.hasPermission('exam:exam:detail');
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t('action.more')}>
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canView && (
                  <DropdownMenuItem onSelect={() => void openView(exam)}>
                    {t('action.view')}
                  </DropdownMenuItem>
                )}
                {currentUser.hasPermission('exam:exam:update') && (
                  <DropdownMenuItem onSelect={() => openEdit(exam)}>
                    {t('action.edit')}
                  </DropdownMenuItem>
                )}
                {currentUser.hasPermission('exam:exam:delete') && (
                  <DropdownMenuItem onSelect={() => setDeletingExam(exam)}>
                    {t('action.delete')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [currentUser, openEdit, openView, t],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          currentUser.hasPermission('exam:exam:create') ? (
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              {t('action.create')}
            </Button>
          ) : undefined
        }
      />

      <NxTable
        data={examsQuery.data?.content ?? []}
        columns={columns}
        loading={examsQuery.isLoading}
        emptyText={t('empty')}
        getRowId={(row) => String(row.id)}
        pagination={{
          page: examsQuery.data?.page ?? page,
          size: examsQuery.data?.size ?? PAGE_SIZE,
          totalElements: examsQuery.data?.totalElements ?? 0,
          totalPages: examsQuery.data?.totalPages ?? 0,
        }}
        paginationInfoTemplate={t('pagination.info', {
          total: '{total}',
          page: '{page}',
          pages: '{pages}',
        })}
        previousLabel={t('pagination.prev')}
        nextLabel={t('pagination.next')}
        onPaginationChange={(next) => {
          if (next.page !== page) {
            setPage(next.page);
          }
        }}
      />

      {/* 创建 / 编辑 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingExam ? t('dialog.editTitle') : t('dialog.createTitle')}
            </DialogTitle>
            <DialogDescription>{t('dialog.desc')}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="exam-name">{t('field.name')}</Label>
              <Input
                id="exam-name"
                value={formState.name}
                onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
              />
              {nameError && <p className="text-sm text-destructive">{nameError}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="exam-desc">{t('field.description')}</Label>
              <Input
                id="exam-desc"
                value={formState.description}
                onChange={(e) => setFormState((prev) => ({ ...prev, description: e.target.value }))}
              />
            </div>

            {editingExam && (
              <div className="space-y-2">
                <Label>{t('field.status')}</Label>
                <Select
                  value={formState.status}
                  onValueChange={(value) => setFormState((prev) => ({ ...prev, status: value }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">{t('status.draft')}</SelectItem>
                    <SelectItem value="1">{t('status.published')}</SelectItem>
                    <SelectItem value="2">{t('status.archived')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>{t('field.file')}</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => void handlePickPdf(e)}
              />
              {formState.fileId != null ? (
                <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                  <span className="inline-flex items-center gap-2">
                    <FileText className="size-4 text-muted-foreground" />
                    {formState.fileName ?? '-'}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t('action.removeFile')}
                    onClick={() =>
                      setFormState((prev) => ({ ...prev, fileId: null, fileName: null }))
                    }
                  >
                    <X className="size-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="size-4" />
                  {uploading ? t('upload.uploading') : t('action.choosePdf')}
                </Button>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t('action.cancel')}
            </Button>
            <Button
              onClick={() => void submitForm()}
              disabled={createMutation.isPending || updateMutation.isPending || uploading}
            >
              {editingExam ? t('action.save') : t('action.create')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PDF 在线查看 */}
      <Dialog open={!!viewingExam} onOpenChange={(open) => !open && closeView()}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>{viewingExam?.name ?? t('dialog.viewTitle')}</DialogTitle>
            <DialogDescription>{viewingExam?.fileName ?? ''}</DialogDescription>
          </DialogHeader>
          <div className="h-[70vh] w-full">
            {viewLoading && (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                {t('view.loading')}
              </div>
            )}
            {viewError && (
              <div className="flex h-full items-center justify-center text-sm text-destructive">
                {t('view.loadFailed')}
              </div>
            )}
            {!viewLoading && !viewError && pdfUrl && (
              <iframe
                title={viewingExam?.name ?? 'PDF'}
                src={pdfUrl}
                className="h-full w-full rounded-md border"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 删除 */}
      <AlertDialog open={!!deletingExam} onOpenChange={(open) => !open && setDeletingExam(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('dialog.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('confirm.delete', { name: deletingExam?.name ?? '-' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('action.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void submitDelete()}>
              {t('action.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
