import { FolderKanban, Layers } from 'lucide-react';
import type { Project, Workspace } from '../../types';
import { EntityDropdown, type EntityOption } from './EntityDropdown';

interface WorkspaceProjectBarProps {
    workspaces: Workspace[];
    projects: Project[];
    activeWorkspaceId: string | null;
    activeProjectId: string | null;
    onSelectWorkspace: (id: string) => void;
    onCreateWorkspace: (title: string) => Promise<void> | void;
    onRenameWorkspace: (id: string, title: string) => Promise<void> | void;
    onRequestDeleteWorkspace: (item: EntityOption) => void;
    onSelectProject: (id: string) => void;
    onCreateProject: (title: string) => Promise<void> | void;
    onRenameProject: (id: string, title: string) => Promise<void> | void;
    onRequestDeleteProject: (item: EntityOption) => void;
}

export function WorkspaceProjectBar({
                                        workspaces,
                                        projects,
                                        activeWorkspaceId,
                                        activeProjectId,
                                        onSelectWorkspace,
                                        onCreateWorkspace,
                                        onRenameWorkspace,
                                        onRequestDeleteWorkspace,
                                        onSelectProject,
                                        onCreateProject,
                                        onRenameProject,
                                        onRequestDeleteProject,
                                    }: WorkspaceProjectBarProps) {
    return (
        <div className="p-2 border-b border-[#2a2a2a] bg-[#161616] space-y-1.5 shrink-0">
            <EntityDropdown
                label="Воркспейс"
                placeholder="Выберите воркспейс"
                createPlaceholder="Название воркспейса..."
                icon={<Layers size={13} />}
                items={workspaces}
                activeId={activeWorkspaceId}
                onSelect={onSelectWorkspace}
                onCreate={onCreateWorkspace}
                onRename={onRenameWorkspace}
                onRequestDelete={onRequestDeleteWorkspace}
            />

            <EntityDropdown
                label="Проект"
                placeholder={activeWorkspaceId ? 'Выберите проект' : 'Сначала воркспейс'}
                createPlaceholder="Название проекта..."
                icon={<FolderKanban size={13} />}
                items={projects}
                activeId={activeProjectId}
                disabled={!activeWorkspaceId}
                onSelect={onSelectProject}
                onCreate={onCreateProject}
                onRename={onRenameProject}
                onRequestDelete={onRequestDeleteProject}
            />
        </div>
    );
}