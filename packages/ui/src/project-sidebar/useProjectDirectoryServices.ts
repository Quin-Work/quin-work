import { useMemo } from "react";
import type { IProjectService } from "@/project-sidebar/contract.js";

/** 目录查询沿用项目的 Host 路由，手机无需桌面专用 attachment，也不借当前 tab 的文件服务。 */
export function useProjectDirectoryServices(service: IProjectService, hostId?: string) {
  return useMemo(
    () => ({
      services: {
        systemService: {
          info: async () => ({ homedir: (await service.readDirectory({ hostId })).path }),
        },
        fileService: {
          // DirectoryBrowser 要的是 FileEntry（type 收窄成 "directory" | "file"）；
          // 服务的 readDirectory 返回宽松的 type: string，这里按非目录即文件收窄。
          readdir: async (params: { path: string; includeHidden?: boolean }) =>
            (await service.readDirectory({ ...params, hostId })).entries.map((entry) => ({
              ...entry,
              type: entry.type === "directory" ? ("directory" as const) : ("file" as const),
            })),
        },
      },
    }),
    [service, hostId],
  );
}
