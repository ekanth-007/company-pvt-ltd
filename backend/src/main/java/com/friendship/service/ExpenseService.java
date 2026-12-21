package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.CompanyWorkflowRequests.ExpenseStatusPatchRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ExpenseUpsertRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.ExpenseDto;

public interface ExpenseService {

    PagedResponse<ExpenseDto> listExpenses(String search, String category, String status, Long projectId, Integer page, Integer pageSize);

    ExpenseDto createExpense(ExpenseUpsertRequest request, String ipAddress);

    ExpenseDto updateExpenseStatus(Long id, ExpenseStatusPatchRequest request, String ipAddress);

    void deleteExpense(Long id, String ipAddress);
}
