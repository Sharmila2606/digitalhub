import { accountsRequests } from "@/features/accounts/api/accounts-requests";
import { domainsRequests } from "@/features/domains/api/domains-requests";
import { hostingRequests } from "@/features/hosting/api/hosting-requests";
import { emailRequests } from "@/features/emails/api/email-requests";
import { subscriptionRequests } from "@/features/subscriptions/api/subscription-requests";
import { apiRequests } from "@/features/api-management/api/api-requests";

export const resourceRequests = {
  account: accountsRequests,
  domain: domainsRequests,
  hosting: hostingRequests,
  email: emailRequests,
  subscription: subscriptionRequests,
  api: apiRequests,
};