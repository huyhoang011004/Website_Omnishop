import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import { blogsService } from '../blogs.service';
import type { Blog, BlogMutationPayload } from '../blogs.types';

const BLOGS_QUERY_KEY = 'admin-blogs';

export function useBlogs() {
  const queryClient = useQueryClient();

  const [blogsPage, setBlogsPage] = useState(1);
  const [blogsCategoryFilter, setBlogsCategoryFilterState] = useState('all');
  const [blogsSearch, setBlogsSearchState] = useState('');

  const [showCreateBlogModal, setShowCreateBlogModal] = useState(false);
  const [showEditBlogModal, setShowEditBlogModal] = useState(false);
  const [showDeleteBlogModal, setShowDeleteBlogModal] = useState(false);
  const [selectedBlog, setSelectedBlog] = useState<Blog | null>(null);

  const setBlogsCategoryFilter = (category: string) => {
    setBlogsCategoryFilterState(category);
    setBlogsPage(1);
  };

  const setBlogsSearch = (search: string) => {
    setBlogsSearchState(search);
    setBlogsPage(1);
  };

  const categoryParam =
    blogsCategoryFilter === 'all' ? undefined : blogsCategoryFilter;

  const { data, isLoading: blogLoading } = useQuery({
    queryKey: [
      BLOGS_QUERY_KEY,
      { page: blogsPage, category: categoryParam, keyword: blogsSearch },
    ],
    queryFn: () =>
      blogsService.getBlogs({
        category: categoryParam,
        keyword: blogsSearch || undefined,
        page: blogsPage,
        limit: 8,
      }),
  });

  const invalidateBlogs = () =>
    queryClient.invalidateQueries({ queryKey: [BLOGS_QUERY_KEY] });

  const createMutation = useMutation({
    mutationFn: (payload: BlogMutationPayload) => blogsService.createBlog(payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã tạo bài viết thành công!');
      setShowCreateBlogModal(false);
      void invalidateBlogs();
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Tạo bài viết thất bại.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: BlogMutationPayload }) =>
      blogsService.updateBlog(id, payload),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã cập nhật bài viết thành công!');
      setShowEditBlogModal(false);
      void invalidateBlogs();
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Cập nhật bài viết thất bại.'));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => blogsService.toggleBlogStatus(id),
    onSuccess: (res) => {
      toast.success(
        res.message || 'Đã thay đổi trạng thái bài viết thành công!',
      );
      void invalidateBlogs();
    },
    onError: (err) => {
      toast.error(
        extractErrorMessage(err, 'Thay đổi trạng thái bài viết thất bại.'),
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => blogsService.deleteBlog(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa bài viết thành công!');
      setShowDeleteBlogModal(false);
      void invalidateBlogs();
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Xóa bài viết thất bại.'));
    },
  });

  return {
    blogsData: data?.data ?? [],
    blogsPage: data?.currentPage ?? blogsPage,
    setBlogsPage,
    blogsTotalPages: data?.pages ?? 1,
    blogsTotalCount: data?.total ?? 0,
    blogsCategoryFilter,
    setBlogsCategoryFilter,
    blogsSearch,
    setBlogsSearch,
    blogLoading,
    showCreateBlogModal,
    setShowCreateBlogModal,
    showEditBlogModal,
    setShowEditBlogModal,
    showDeleteBlogModal,
    setShowDeleteBlogModal,
    selectedBlog,
    setSelectedBlog,
    createBlogPending: createMutation.isPending,
    editBlogPending: updateMutation.isPending,
    deleteBlogPending: deleteMutation.isPending,
    createBlog: createMutation.mutate,
    updateBlog: updateMutation.mutate,
    toggleBlogActive: toggleMutation.mutate,
    confirmDeleteBlog: () => {
      if (selectedBlog) {
        deleteMutation.mutate(selectedBlog._id);
      }
    },
  };
}
