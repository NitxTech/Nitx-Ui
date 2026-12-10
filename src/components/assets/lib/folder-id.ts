// Every product knows a folder by its uuid: in folder_uuid, the
// /api/folders/{folder} routes (bound by uuid on the backend) and parent_id
// (the parent's uuid). The backend's FolderResource used to send the uuid as
// `id`; from nitx-backend f5351963 (2026-12-08) it sends the numeric row id as
// `id` and the uuid as `uuid`. A number in `id` opened the wrong folder and
// sent /api/folders/{number}, which 404s. So `id` is always the uuid here, as a
// string, whichever shape arrives; the old shape passes through unchanged.
// Children get the same treatment.
type FolderLike = { id?: unknown; uuid?: unknown; children?: unknown };

export const withFolderUuidId = <T extends FolderLike>(folder: T): T => {
  if (!folder || typeof folder !== "object") return folder;
  const key = folder.uuid || folder.id;
  return {
    ...folder,
    id: key === undefined || key === null ? folder.id : String(key),
    ...(Array.isArray(folder.children)
      ? { children: folder.children.map((child) => withFolderUuidId(child as FolderLike)) }
      : {}),
  };
};
