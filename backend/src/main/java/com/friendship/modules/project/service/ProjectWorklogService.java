package com.friendship.modules.project.service;

import com.friendship.dto.PagedResponse;
import com.friendship.modules.project.dto.ProjectWorklogRequest;
import com.friendship.modules.project.dto.ProjectWorklogResponse;
import com.friendship.modules.project.dto.ProjectWorklogSummary;
import java.time.LocalDate;
import java.util.List;

public interface ProjectWorklogService {

    ProjectWorklogResponse createWorklog(ProjectWorklogRequest request, Long actorId);

    ProjectWorklogResponse getWorklog(Long id, Long actorId);

    PagedResponse<ProjectWorklogResponse> listWorklogs(
            Long projectId,
            Long userId,
            LocalDate dateFrom,
            LocalDate dateTo,
            Integer page,
            Integer pageSize,
            Long actorId,
            boolean isManagerOrAdmin
    );

    ProjectWorklogSummary getSummary(Long projectId, LocalDate dateFrom, LocalDate dateTo);

    ProjectWorklogResponse approveWorklog(Long id, Long actorId);

    void deleteWorklog(Long id, Long actorId);
}
