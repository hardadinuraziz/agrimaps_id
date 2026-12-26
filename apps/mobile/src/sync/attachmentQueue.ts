export type AttachmentUpload = {
  id: string;
  fileUri: string;
  entityType: string;
  entityId: string;
  organizationId: string;
  mimeType: string;
  status: 'PENDING' | 'UPLOADING' | 'UPLOADED' | 'FAILED';
  retryCount: number;
  createdAt: string;
};

const queue: AttachmentUpload[] = [];

export function enqueueAttachment(upload: Omit<AttachmentUpload, 'status' | 'retryCount'>): void {
  queue.push({
    ...upload,
    status: 'PENDING',
    retryCount: 0,
  });
}

export function getPendingAttachments(): AttachmentUpload[] {
  return queue.filter((a) => a.status === 'PENDING' || a.status === 'FAILED');
}

export function markAttachmentStatus(id: string, status: AttachmentUpload['status']): void {
  const item = queue.find((a) => a.id === id);
  if (item) item.status = status;
}
