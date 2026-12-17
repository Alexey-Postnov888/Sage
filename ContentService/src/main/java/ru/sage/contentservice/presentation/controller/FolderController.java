package ru.sage.contentservice.presentation.controller;

import lombok.experimental.ExtensionMethod;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
//import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ru.sage.contentservice.domain.usecase.FolderUseCase;
import ru.sage.contentservice.presentation.mapper.FolderMapper;
import ru.sage.contentservice.presentation.model.FolderRequest;
import ru.sage.contentservice.presentation.model.FolderResponse;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/folders")
@ExtensionMethod(FolderMapper.class)
public class FolderController {

    private final FolderUseCase folderUseCase;

    @Autowired
    FolderController(FolderUseCase folderUseCase) {
        this.folderUseCase = folderUseCase;
    }

    //TODO сделать проверку на доступ глубже
    @GetMapping("/")
    public ResponseEntity<List<FolderResponse>> getAllFolders(@RequestParam String userId) {
        var folders = folderUseCase.getAllFolders(userId).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(folders));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInFolderProject(#folder_id, 'OWNER', 'EDITOR', 'VIEWER')")
    @GetMapping("/{folder_id}")
    public ResponseEntity<FolderResponse> getFolderById(@PathVariable UUID folder_id) {
        var folder = folderUseCase.getFolderById(folder_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(folder));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInProject(#folder.projectId(), 'OWNER', 'EDITOR')")
    @PostMapping("/create")
    public ResponseEntity<FolderResponse> createFolder(
            @RequestBody FolderRequest folder
    ) {
        var created = folderUseCase.createFolder(folder.projectId(), folder.parentId(), folder.userId(), folder.title()).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(created));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInFolderProject(#folder_id, 'OWNER', 'EDITOR')")
    @PostMapping("/update/{folder_id}")
    public ResponseEntity<FolderResponse> updateFolder(@RequestBody FolderRequest folder, @PathVariable UUID folder_id) {
        var updated = folderUseCase.updateFolder(folder.projectId(), folder.parentId(), folder.title(), folder_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

    @PostMapping("/update-owner/{folder_id}")
    public ResponseEntity<FolderResponse> changeFolderOwner(@RequestBody String userId, @PathVariable UUID folder_id) {
        var updated = folderUseCase.changeFolderOwner(userId, folder_id).toPresentation();
        return ResponseEntity.of(Optional.ofNullable(updated));
    }

//    @PreAuthorize("@accessSecurity.hasRoleInFolderProject(#folder_id, 'OWNER', 'EDITOR')")
    @DeleteMapping("/delete/{folder_id}")
    public ResponseEntity<UUID> deleteFolder(@PathVariable UUID folder_id) {

        UUID id = folderUseCase.deleteFolder(folder_id);
        return ResponseEntity.of(Optional.ofNullable(id));
    }
}
