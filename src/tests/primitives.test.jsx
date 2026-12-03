import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Bell } from 'lucide-react';
import { AppProviders } from '@/app/providers/AppProviders';
import { Alert } from '@/components/feedback/Alert';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { useToast } from '@/components/feedback/ToastProvider';
import { FormField } from '@/components/forms/FormField';
import { DataTable } from '@/components/tables/DataTable';
import { Pagination } from '@/components/tables/Pagination';
import { Badge } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { ChartContainer } from '@/components/charts/ChartContainer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';

function ToastTester() {
  const { toast } = useToast();
  return (
    <Button
      onClick={() => toast({ title: 'Saved', description: 'Record updated.', variant: 'success' })}
    >
      Trigger Toast
    </Button>
  );
}

function ThrowOnRender() {
  throw new Error('Boom');
}

describe('Shared UI primitives and accessibility', () => {
  it('renders Button and IconButton with accessible labels and focus ring classes', () => {
    render(
      <div>
        <Button>Submit</Button>
        <IconButton aria-label="Notifications">
          <Bell className="h-4 w-4" />
        </IconButton>
      </div>
    );

    const btn = screen.getByRole('button', { name: 'Submit' });
    const iconBtn = screen.getByRole('button', { name: 'Notifications' });

    expect(btn.className).toContain('focus-visible:ring-2');
    expect(iconBtn.className).toContain('focus-visible:ring-2');
  });

  it('connects FormField label, input, and validation error via aria attributes', () => {
    render(
      <FormField id="email" label="Work Email" required error="Email is required">
        <Input placeholder="name@company.com" />
      </FormField>
    );

    const input = screen.getByLabelText(/Work Email/i);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
    expect(screen.getByRole('alert')).toHaveTextContent('Email is required');
  });

  it('renders Textarea, Badge, and Alert with semantic text', () => {
    render(
      <div>
        <Textarea aria-label="Project summary" />
        <Badge variant="success">ACTIVE</Badge>
        <Alert variant="warning" title="Heads up">
          Review details before continuing.
        </Alert>
      </div>
    );

    expect(screen.getByLabelText('Project summary')).toBeInTheDocument();
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Heads up');
  });

  it('opens Dialog with accessible title and closes on close button', async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Open Modal</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Action</DialogTitle>
            <DialogDescription>Dialog accessibility check.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );

    await user.click(screen.getByRole('button', { name: 'Open Modal' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Confirm Action')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close dialog' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('switches Tabs using keyboard/click interactions', async () => {
    const user = userEvent.setup();
    render(
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">Overview content</TabsContent>
        <TabsContent value="activity">Activity content</TabsContent>
      </Tabs>
    );

    expect(screen.getByText('Overview content')).toBeVisible();
    await user.click(screen.getByRole('tab', { name: 'Activity' }));
    expect(screen.getByText('Activity content')).toBeVisible();
  });

  it('renders DataTable loading, empty, error, and populated states plus Pagination', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onPageChange = vi.fn();

    const { rerender } = render(<DataTable isLoading columns={[]} data={[]} />);
    expect(screen.getByLabelText('Loading table data')).toBeInTheDocument();

    rerender(<DataTable columns={[]} data={[]} emptyTitle="No leads" />);
    expect(screen.getByText('No leads')).toBeInTheDocument();

    rerender(
      <DataTable
        columns={[]}
        data={[]}
        error={{ message: 'Network unavailable' }}
        onRetry={onRetry}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <div>
        <DataTable
          caption="Sample items"
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'status', header: 'Status' },
          ]}
          data={[{ id: '1', name: 'Discovery', status: 'ACTIVE' }]}
        />
        <Pagination page={1} totalPages={3} onPageChange={onPageChange} />
      </div>
    );

    expect(screen.getByText('Discovery')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('announces Toast notifications and catches errors in ErrorBoundary', async () => {
    const user = userEvent.setup();
    render(
      <AppProviders>
        <ToastTester />
      </AppProviders>
    );

    await user.click(screen.getByRole('button', { name: 'Trigger Toast' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <ThrowOnRender />
      </ErrorBoundary>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Unexpected interface error');
    consoleSpy.mockRestore();
  });

  it('renders Select, DropdownMenu, and ChartContainer states', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Select defaultValue="web">
          <SelectTrigger aria-label="Service type">
            <SelectValue placeholder="Choose service" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="web">Web Applications</SelectItem>
            <SelectItem value="cloud">Cloud Consulting</SelectItem>
          </SelectContent>
        </Select>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button>Actions</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>View details</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <ChartContainer title="Pipeline Trend" isEmpty />
      </div>
    );

    expect(screen.getByRole('combobox', { name: 'Service type' })).toHaveTextContent(
      'Web Applications'
    );
    expect(screen.getByText('Pipeline Trend')).toBeInTheDocument();
    expect(screen.getByText('No chart data')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    expect(await screen.findByRole('menuitem', { name: 'View details' })).toBeInTheDocument();
  });
});
