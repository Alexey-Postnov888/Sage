//package ru.sage.contentservice.data.security;
//
//import org.jooq.DSLContext;
//import org.springframework.beans.factory.annotation.Autowired;
//import org.springframework.stereotype.Component;
//import ru.sage.contentservice.data.model.db.*;
//import ru.sage.contentservice.domain.security.CurrentUserProvider;
//
//import java.util.UUID;
//
//@Component("accessSecurity")
//public class AccessSecurity {
//
//    private final DSLContext dslContext;
//    private final CurrentUserProvider currentUserProvider;
//
//    @Autowired
//    AccessSecurity(DSLContext dslContext, CurrentUserProvider currentUserProvider) {
//        this.dslContext = dslContext;
//        this.currentUserProvider = currentUserProvider;
//    }
//
//    //WORKSPACE
//    // Есть ли у текущего пользователя доступ к воркспейсу (через любой проект в нём)
//    public boolean hasAccessToWorkspace(UUID workspaceId) {
//        if (workspaceId == null) return false;
//
//        String currentUserId = currentUserProvider.getCurrentUserId();
//        if (currentUserId == null) return false;
//
//        return dslContext.fetchExists(
//                dslContext.selectOne()
//                        .from(ProjectEntity.TABLE)
//                        .join(ProjectMemberEntity.TABLE)
//                        .on(ProjectEntity.id.eq(ProjectMemberEntity.projectId))
//                        .where(ProjectEntity.workspaceId.eq(workspaceId))
//                        .and(ProjectMemberEntity.userId.eq(currentUserId))
//        );
//    }
//
//    // Управлять воркспейсом может только владелец
//    public boolean canManageWorkspace(UUID workspaceId) {
//        if (workspaceId == null) return false;
//
//        String currentUserId = currentUserProvider.getCurrentUserId();
//        if (currentUserId == null) return false;
//
//        return dslContext.fetchExists(
//                dslContext.selectOne()
//                        .from(WorkspaceEntity.TABLE)
//                        .where(WorkspaceEntity.id.eq(workspaceId))
//                        .and(WorkspaceEntity.userId.eq(currentUserId))
//        );
//    }
//
//    //PROJECT
//    public boolean hasRoleInProject(UUID projectId, String... allowedRoles) {
//        if (projectId == null) return false;
//
//        String currentUserId = currentUserProvider.getCurrentUserId();
//        if (currentUserId == null) return false;
//
//        return dslContext.fetchExists(
//                dslContext.selectOne()
//                        .from(ProjectMemberEntity.TABLE)
//                        .where(ProjectMemberEntity.projectId.eq(projectId))
//                        .and(ProjectMemberEntity.userId.eq(currentUserId))
//                        .and(ProjectMemberEntity.role.in(allowedRoles))
//        );
//    }
//
//    //NOTE
//    public boolean hasRoleInNoteProject(UUID noteId, String... allowedRoles) {
//        if (noteId == null) return false;
//
//        String currentUserId = currentUserProvider.getCurrentUserId();
//        if (currentUserId == null) return false;
//
//        return dslContext.fetchExists(
//                dslContext.selectOne()
//                        .from(NoteEntity.TABLE)
//                        .join(ProjectMemberEntity.TABLE)
//                        .on(ProjectMemberEntity.projectId.eq(NoteEntity.projectId))
//                        .where(NoteEntity.id.eq(noteId))
//                        .and(ProjectMemberEntity.userId.eq(currentUserId))
//                        .and(ProjectMemberEntity.role.in(allowedRoles))
//        );
//    }
//
//    //FOLDER
//    public boolean hasRoleInFolderProject(UUID folderId, String... allowedRoles) {
//        if (folderId == null) return false;
//
//        String currentUserId = currentUserProvider.getCurrentUserId();
//        if (currentUserId == null) return false;
//
//        return dslContext.fetchExists(
//                dslContext.selectOne()
//                        .from(FolderEntity.TABLE)
//                        .join(ProjectMemberEntity.TABLE)
//                        .on(ProjectMemberEntity.projectId.eq(FolderEntity.projectId))
//                        .where(FolderEntity.id.eq(folderId))
//                        .and(ProjectMemberEntity.userId.eq(currentUserId))
//                        .and(ProjectMemberEntity.role.in(allowedRoles))
//        );
//    }
//
//    //FILE
//    public boolean hasRoleInFileProject(UUID fileId, String... allowedRoles) {
//        if (fileId == null) return false;
//
//        String currentUserId = currentUserProvider.getCurrentUserId();
//        if (currentUserId == null) return false;
//
//        return dslContext.fetchExists(
//                dslContext.selectOne()
//                        .from(FileEntity.TABLE)
//                        .join(ProjectMemberEntity.TABLE)
//                        .on(ProjectMemberEntity.projectId.eq(FileEntity.bucket.cast(UUID.class)))
//                        .where(FileEntity.id.eq(fileId))
//                        .and(ProjectMemberEntity.userId.eq(currentUserId))
//                        .and(ProjectMemberEntity.role.in(allowedRoles))
//        );
//    }
//}
