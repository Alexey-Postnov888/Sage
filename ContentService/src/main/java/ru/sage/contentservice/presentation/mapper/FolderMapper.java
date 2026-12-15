package ru.sage.contentservice.presentation.mapper;

import lombok.experimental.UtilityClass;
import ru.sage.contentservice.domain.model.FolderDomain;
import ru.sage.contentservice.domain.model.NoteDomain;
import ru.sage.contentservice.presentation.model.FolderResponse;
import ru.sage.contentservice.presentation.model.NoteResponse;

import java.util.List;

@UtilityClass
public class FolderMapper {

    public static FolderResponse toPresentation(FolderDomain folder) {

        if (folder == null) {
            return null;
        }

        return new FolderResponse(
                folder.id(),
                folder.userId(),
                folder.projectId(),
                folder.parentId(),
                folder.title(),
                folder.createdAt(),
                folder.updatedAt()
        );
    }

    public static List<FolderResponse> toPresentation(List<FolderDomain> folders) {
        return folders.stream().map(x -> new FolderResponse(
                x.id(),
                x.userId(),
                x.projectId(),
                x.parentId(),
                x.title(),
                x.createdAt(),
                x.updatedAt()
        )).toList();
    }
}
