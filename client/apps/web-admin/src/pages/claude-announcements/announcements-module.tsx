// 公告模块主入口 — 对接真实后端 API
// 视图状态：list / detail / editor（1:1 对齐 prototype AnnouncementsModule）

import {
  noticeQueryKeys,
  useBatchDeleteNotices,
  useCreateNotice,
  useDeleteNotice,
  useDuplicateNotice,
  useNoticeDetail,
  useNoticeList,
  usePublishNotice,
  useRevokeNotice,
  useUpdateNotice,
} from '@mb/api-sdk';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { adaptNoticeDetailVo, adaptNoticeVo } from './adapters';
import { AnnouncementDetail as AnnouncementsDetail } from './announcements-detail';
import { AnnouncementEditor as AnnouncementsEditor } from './announcements-editor';
import { AnnouncementsList } from './announcements-list';
import type { EditorFormData, ViewState } from './types';

// ---- 辅助：把 EditorFormData 转为 API cmd ----
function toCreateCmd(data: EditorFormData) {
  return {
    title: data.title,
    content: data.content,
    pinned: data.pinned,
    startTime: data.scheduled_at || undefined,
    endTime: data.expires_at || undefined,
  };
}

function toUpdateCmd(data: EditorFormData, version: number) {
  return {
    title: data.title,
    content: data.content,
    pinned: data.pinned,
    startTime: data.scheduled_at || undefined,
    endTime: data.expires_at || undefined,
    version,
  };
}

// ---- 发布 targets：基于 audience 生成 NoticeTarget[] ----
function toPublishTargets(data: EditorFormData) {
  if (data.audience.type === 'all') {
    return [{ targetType: 'ALL' }];
  }
  const targets: { targetType: string; targetId?: number }[] = [];
  for (const id of data.audience.depts) targets.push({ targetType: 'DEPT', targetId: id });
  for (const id of data.audience.roles) targets.push({ targetType: 'ROLE', targetId: id });
  return targets.length > 0 ? targets : [{ targetType: 'ALL' }];
}

export function AnnouncementsModule() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<ViewState>({ mode: 'list' });

  // ---- 列表查询 ----
  const { data: listData, isLoading: listLoading } = useNoticeList(
    { page: 1, size: 100 },
    { query: { queryKey: noticeQueryKeys.list({ page: 1, size: 100 }) } },
  );

  // ---- 详情查询（仅 detail/editor 模式用）----
  const detailId = view.id ?? view.editId ?? 0;
  const detailEnabled = (view.mode === 'detail' || view.mode === 'editor') && detailId > 0;
  const { data: detailData, isLoading: detailLoading } = useNoticeDetail(detailId, {
    query: {
      enabled: detailEnabled,
      queryKey: noticeQueryKeys.detail(detailId),
    },
  });

  // ---- Mutations ----
  const createMut = useCreateNotice();
  const updateMut = useUpdateNotice();
  const deleteMut = useDeleteNotice();
  const publishMut = usePublishNotice();
  const revokeMut = useRevokeNotice();
  const dupMut = useDuplicateNotice();
  const batchDelMut = useBatchDeleteNotices();

  const invalidateList = () =>
    queryClient.invalidateQueries({ queryKey: noticeQueryKeys.list({ page: 1, size: 100 }) });
  const invalidateDetail = (id: number) =>
    queryClient.invalidateQueries({ queryKey: noticeQueryKeys.detail(id) });

  // ---- 导航 ----
  const openDetail = (id: number) => setView({ mode: 'detail', id });
  const openCreate = () => setView({ mode: 'editor', editId: null });
  const openEdit = (id: number) => setView({ mode: 'editor', editId: id });
  const backToList = () => setView({ mode: 'list' });

  // ---- 适配数据 ----
  const listItems = (listData?.content ?? []).map(adaptNoticeVo);
  const detailItem = detailData ? adaptNoticeDetailVo(detailData) : null;
  // 编辑时优先用详情数据，无详情时用列表中找到的数据
  const editorSeed =
    view.editId != null
      ? detailData
        ? adaptNoticeDetailVo(detailData)
        : (listItems.find((a) => a.id === view.editId) ?? null)
      : null;

  // ---- 操作处理 ----
  const handleSave = async (data: EditorFormData, publish: boolean) => {
    try {
      if (view.editId != null) {
        // 编辑
        const version = detailData?.version ?? 1;
        const updated = await updateMut.mutateAsync({
          id: view.editId,
          data: toUpdateCmd(data, version),
        });
        if (publish && updated.id) {
          await publishMut.mutateAsync({
            id: updated.id,
            data: { targets: toPublishTargets(data) },
          });
        }
        invalidateDetail(view.editId);
      } else {
        // 新建
        const created = await createMut.mutateAsync({ data: toCreateCmd(data) });
        if (publish && created.id) {
          await publishMut.mutateAsync({
            id: created.id,
            data: { targets: toPublishTargets(data) },
          });
        }
      }
      toast.success(publish ? '公告已发布' : '草稿已保存');
      invalidateList();
      backToList();
    } catch {
      toast.error('操作失败，请重试');
    }
  };

  const handleDelete = (id: number) => {
    if (!window.confirm('确认删除此公告?')) return;
    deleteMut.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success('已删除');
          invalidateList();
          if (view.id === id) backToList();
        },
        onError: () => toast.error('删除失败'),
      },
    );
  };

  const handleBatchDelete = (ids: number[]) => {
    batchDelMut.mutate(
      { data: { ids } },
      {
        onSuccess: () => {
          toast.success(`已删除 ${ids.length} 条`);
          invalidateList();
        },
        onError: () => toast.error('批量删除失败'),
      },
    );
  };

  const handleTogglePin = (id: number) => {
    const item = listItems.find((a) => a.id === id);
    if (!item) return;
    const version = detailData?.version ?? 1;
    updateMut.mutate(
      {
        id,
        data: {
          title: item.title,
          content: item.content,
          pinned: !item.pinned,
          version,
        },
      },
      {
        onSuccess: () => {
          toast.success(item.pinned ? '已取消置顶' : '已置顶');
          invalidateList();
          invalidateDetail(id);
        },
        onError: () => toast.error('操作失败'),
      },
    );
  };

  const handleDuplicate = (id: number) => {
    dupMut.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success('已复制为草稿');
          invalidateList();
        },
        onError: () => toast.error('复制失败'),
      },
    );
  };

  const handlePublish = (id: number) => {
    publishMut.mutate(
      { id, data: { targets: [{ targetType: 'ALL' }] } },
      {
        onSuccess: () => {
          toast.success('公告已发布');
          invalidateList();
          invalidateDetail(id);
        },
        onError: () => toast.error('发布失败'),
      },
    );
  };

  const handleRevoke = (id: number) => {
    revokeMut.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success('公告已撤回');
          invalidateList();
          invalidateDetail(id);
        },
        onError: () => toast.error('撤回失败'),
      },
    );
  };

  // ---- 渲染 ----
  if (view.mode === 'detail') {
    if (!detailItem && !detailLoading) {
      backToList();
      return null;
    }
    return (
      <AnnouncementsDetail
        item={
          detailItem ?? {
            id: view.id ?? 0,
            title: '',
            summary: '',
            content: '',
            category: 'other',
            priority: 'normal',
            status: 'draft',
            pinned: false,
            cover_tone: '#D97757',
            audience: { type: 'all', roles: [], depts: [] },
            channels: [],
            author: '',
            published_at: null,
            scheduled_at: null,
            expires_at: null,
            stats: { views: 0, reads: 0, total_targets: 0, comments: 0, reactions: 0 },
          }
        }
        loading={detailLoading}
        onBack={backToList}
        onEdit={() => openEdit(view.id ?? 0)}
        onDelete={() => handleDelete(view.id ?? 0)}
        onTogglePin={() => handleTogglePin(view.id ?? 0)}
        onDuplicate={() => handleDuplicate(view.id ?? 0)}
        onPublish={() => handlePublish(view.id ?? 0)}
        onRevoke={() => handleRevoke(view.id ?? 0)}
      />
    );
  }

  if (view.mode === 'editor') {
    return (
      <AnnouncementsEditor
        seed={editorSeed}
        onCancel={backToList}
        onSaveDraft={(data) => handleSave(data, false)}
        onPublish={(data) => handleSave(data, true)}
      />
    );
  }

  return (
    <AnnouncementsList
      list={listItems}
      loading={listLoading}
      onView={openDetail}
      onCreate={openCreate}
      onEdit={openEdit}
      onDelete={handleDelete}
      onDuplicate={handleDuplicate}
      onTogglePin={handleTogglePin}
      onPublish={handlePublish}
      onRevoke={handleRevoke}
      onBatchDelete={handleBatchDelete}
    />
  );
}
