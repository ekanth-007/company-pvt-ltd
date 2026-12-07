import {
  AlertCircle,
  ArrowRightCircle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileText,
  Flag,
  Mail,
  MessageSquare,
  Phone,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { getStatusMeta } from '@/features/crm/constants/crmVocabulary';

function getSemanticIcon(kind, value) {
  const key = String(value || '')
    .trim()
    .toUpperCase();

  if (kind === 'activity') {
    switch (key) {
      case 'CALL':
        return Phone;
      case 'EMAIL':
        return Mail;
      case 'MEETING':
        return Calendar;
      case 'WHATSAPP':
        return MessageSquare;
      case 'TASK':
        return CheckSquare;
      default:
        return FileText;
    }
  }

  if (kind === 'priority') {
    return key === 'URGENT' ? AlertCircle : Flag;
  }

  switch (key) {
    case 'NEW':
      return Sparkles;
    case 'ASSIGNED':
      return UserCheck;
    case 'QUALIFIED':
    case 'WON':
      return CheckCircle2;
    case 'CONVERTED':
      return ArrowRightCircle;
    case 'LOST':
    case 'UNQUALIFIED':
      return XCircle;
    case 'NURTURING':
    case 'PROPOSAL':
    case 'NEGOTIATION':
      return Clock;
    default:
      return CheckCircle2;
  }
}

/**
 * Accessible CRM status/priority/activity badge combining explicit text label and semantic icon.
 */
export function CrmStatusBadge({ kind = 'enquiry', value, className }) {
  const meta = getStatusMeta(kind, value);
  const Icon = getSemanticIcon(kind, value);

  return (
    <Badge variant={meta.variant} icon={Icon} className={className}>
      {meta.label}
    </Badge>
  );
}
