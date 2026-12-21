import * as React from 'react';
import { BookOpen, Loader2, Plus, Trash2 } from 'lucide-react';
import { Alert } from '@/components/feedback/Alert';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  BLOG_POST_STATUSES,
  DEFAULT_BLOG_CATEGORIES,
  blogPostFormSchema,
} from '@/features/blogs/schemas/blogSchemas';

const selectClassName =
  'flex h-10 w-full rounded-md border border-surface-border bg-surface-white px-3 py-2 text-sm text-ink-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

function slugifyTitle(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$|(?:-){2,}/g, '-');
}

function emptySection() {
  return { heading: '', body: '' };
}

export function BlogEditorDialog({
  open,
  onOpenChange,
  initialPost = null,
  isPending = false,
  serverError = null,
  onSave,
}) {
  const isEditing = Boolean(initialPost?.id);

  const [title, setTitle] = React.useState('');
  const [slug, setSlug] = React.useState('');
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [category, setCategory] = React.useState(DEFAULT_BLOG_CATEGORIES[0]);
  const [status, setStatus] = React.useState('PUBLISHED');
  const [authorRole, setAuthorRole] = React.useState('Friendship Editorial Team');
  const [readTime, setReadTime] = React.useState('5 min read');
  const [publishedLabel, setPublishedLabel] = React.useState('');
  const [summary, setSummary] = React.useState('');
  const [takeaways, setTakeaways] = React.useState(['']);
  const [sections, setSections] = React.useState([emptySection()]);
  const [localError, setLocalError] = React.useState('');

  React.useEffect(() => {
    if (!open) return;
    setLocalError('');
    if (initialPost) {
      setTitle(initialPost.title || '');
      setSlug(initialPost.slug || '');
      setSlugTouched(true);
      setCategory(initialPost.category || DEFAULT_BLOG_CATEGORIES[0]);
      setStatus(initialPost.status || 'PUBLISHED');
      setAuthorRole(initialPost.authorRole || 'Friendship Editorial Team');
      setReadTime(initialPost.readTime || '5 min read');
      setPublishedLabel(initialPost.publishedLabel || initialPost.publishedAt || '');
      setSummary(initialPost.summary || '');
      setTakeaways(
        Array.isArray(initialPost.takeaways) && initialPost.takeaways.length > 0
          ? initialPost.takeaways
          : ['']
      );
      setSections(
        Array.isArray(initialPost.sections) && initialPost.sections.length > 0
          ? initialPost.sections.map((sec) => ({
              heading: sec.heading || '',
              body: Array.isArray(sec.paragraphs) ? sec.paragraphs.join('\n\n') : '',
            }))
          : [emptySection()]
      );
    } else {
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setCategory(DEFAULT_BLOG_CATEGORIES[0]);
      setStatus('PUBLISHED');
      setAuthorRole('Friendship Editorial Team');
      setReadTime('5 min read');
      setPublishedLabel('');
      setSummary('');
      setTakeaways(['']);
      setSections([emptySection()]);
    }
  }, [open, initialPost]);

  const handleTitleChange = (value) => {
    setTitle(value);
    if (!slugTouched) {
      setSlug(slugifyTitle(value));
    }
  };

  const handleTakeawayChange = (index, value) => {
    setTakeaways((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const handleSectionChange = (index, field, value) => {
    setSections((prev) =>
      prev.map((sec, idx) => (idx === index ? { ...sec, [field]: value } : sec))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    const cleanedTakeaways = takeaways.map((t) => t.trim()).filter(Boolean);
    const cleanedSections = sections
      .map((sec) => ({
        heading: sec.heading.trim(),
        paragraphs: sec.body
          .split(/\n{2,}|\r?\n/)
          .map((p) => p.trim())
          .filter(Boolean),
      }))
      .filter((sec) => sec.heading || sec.paragraphs.length > 0);

    const candidate = {
      title: title.trim(),
      slug: slug.trim(),
      category: category.trim(),
      publishedLabel: publishedLabel.trim(),
      readTime: readTime.trim() || '5 min read',
      authorRole: authorRole.trim() || 'Friendship Editorial Team',
      summary: summary.trim(),
      takeaways: cleanedTakeaways,
      sections: cleanedSections,
      status,
    };

    const parsed = blogPostFormSchema.safeParse(candidate);
    if (!parsed.success) {
      setLocalError(parsed.error.issues[0]?.message || 'Check required blog article fields.');
      return;
    }

    await onSave(parsed.data);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-brand-blue" aria-hidden="true" />
            <span>{isEditing ? 'Edit Blog Article' : 'Create Blog Article'}</span>
          </DialogTitle>
          <DialogDescription>
            Publish engineering articles and insights directly to the public website{' '}
            <code>/blog</code> directory, or save as a draft first.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {localError || serverError ? (
            <Alert variant="error" title="Unable to save blog article">
              {localError || serverError?.message || 'Save failed.'}
            </Alert>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="blog-title" label="Article Title" required>
              <Input
                id="blog-title"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                disabled={isPending}
                placeholder="e.g. Zero-Downtime Migrations with Flyway"
              />
            </FormField>

            <FormField id="blog-slug" label="URL Slug (Optional)">
              <Input
                id="blog-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                disabled={isPending}
                placeholder="auto-generated-from-title"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField id="blog-category" label="Category" required>
              <Input
                id="blog-category"
                list="blog-category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={isPending}
                placeholder="Architecture"
              />
              <datalist id="blog-category-suggestions">
                {DEFAULT_BLOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </FormField>

            <FormField id="blog-status" label="Publication Status" required>
              <select
                id="blog-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={isPending}
                className={selectClassName}
              >
                {BLOG_POST_STATUSES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'PUBLISHED'
                      ? 'Published (Live on Website)'
                      : opt === 'DRAFT'
                        ? 'Draft (Hidden from Public)'
                        : 'Archived'}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="blog-read-time" label="Read Time">
              <Input
                id="blog-read-time"
                value={readTime}
                onChange={(e) => setReadTime(e.target.value)}
                disabled={isPending}
                placeholder="5 min read"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="blog-author-role" label="Author / Practice Label">
              <Input
                id="blog-author-role"
                value={authorRole}
                onChange={(e) => setAuthorRole(e.target.value)}
                disabled={isPending}
                placeholder="Friendship Architecture Practice"
              />
            </FormField>

            <FormField id="blog-published-label" label="Publication Label (Optional)">
              <Input
                id="blog-published-label"
                value={publishedLabel}
                onChange={(e) => setPublishedLabel(e.target.value)}
                disabled={isPending}
                placeholder="Defaults to publish date or Editorial Guide"
              />
            </FormField>
          </div>

          <FormField id="blog-summary" label="Summary / Excerpt" required>
            <Textarea
              id="blog-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              disabled={isPending}
              placeholder="Concise overview shown on blog cards and page lead..."
            />
          </FormField>

          <div className="space-y-2 rounded-md border border-surface-border bg-surface-subtle/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-navy-950">Key Takeaways</p>
                <p className="text-xs text-ink-muted">
                  Bullet points highlighted at the top of the article detail view.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setTakeaways((prev) => [...prev, ''])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Takeaway</span>
              </Button>
            </div>
            <div className="space-y-2">
              {takeaways.map((item, idx) => (
                <div key={`takeaway-${idx}`} className="flex items-center gap-2">
                  <Input
                    aria-label={`Key takeaway ${idx + 1}`}
                    value={item}
                    onChange={(e) => handleTakeawayChange(idx, e.target.value)}
                    disabled={isPending}
                    placeholder={`Takeaway point #${idx + 1}`}
                  />
                  {takeaways.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isPending}
                      onClick={() =>
                        setTakeaways((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                      }
                      aria-label={`Remove takeaway ${idx + 1}`}
                    >
                      <Trash2 className="h-4 w-4 text-status-danger" aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-md border border-surface-border bg-surface-subtle/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-navy-950">Article Sections</p>
                <p className="text-xs text-ink-muted">
                  Add one or more sections. Separate multiple paragraphs with new lines.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => setSections((prev) => [...prev, emptySection()])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Section</span>
              </Button>
            </div>

            <div className="space-y-4">
              {sections.map((section, idx) => (
                <div
                  key={`section-${idx}`}
                  className="space-y-3 rounded-md border border-surface-border bg-surface-white p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      Section {idx + 1}
                    </span>
                    {sections.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          setSections((prev) => prev.filter((_, secIdx) => secIdx !== idx))
                        }
                        aria-label={`Remove section ${idx + 1}`}
                      >
                        <Trash2 className="h-4 w-4 text-status-danger" aria-hidden="true" />
                        <span>Remove</span>
                      </Button>
                    ) : null}
                  </div>

                  <FormField id={`blog-sec-heading-${idx}`} label="Section Heading" required>
                    <Input
                      id={`blog-sec-heading-${idx}`}
                      value={section.heading}
                      onChange={(e) => handleSectionChange(idx, 'heading', e.target.value)}
                      disabled={isPending}
                      placeholder="e.g. Architecture Principles"
                    />
                  </FormField>

                  <FormField id={`blog-sec-body-${idx}`} label="Section Content" required>
                    <Textarea
                      id={`blog-sec-body-${idx}`}
                      rows={4}
                      value={section.body}
                      onChange={(e) => handleSectionChange(idx, 'body', e.target.value)}
                      disabled={isPending}
                      placeholder="Write the section paragraphs..."
                    />
                  </FormField>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{isEditing ? 'Save Changes' : 'Create Blog Post'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
