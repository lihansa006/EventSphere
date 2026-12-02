const services = ['AWS API Gateway', 'AWS Lambda', 'Amazon DynamoDB', 'Amazon SQS', 'Amazon Cognito', 'S3 + CloudFront'];

export function renderFooter(container) {
  container.innerHTML = `
    <footer class="w-full bg-surface-container-low shadow-[0_-1px_4px_rgba(0,0,0,0.02)] mt-auto py-space-lg">
      <div class="max-w-[1440px] mx-auto px-margin-sm lg:px-margin-lg flex flex-col items-center justify-center text-center gap-space-xs">
        <p class="font-label-md text-label-md text-on-surface-variant font-medium tracking-tight">EventSphere Ticketing – COMP60010 ECDWA2 Pilot (synthetic data)</p>
        <div class="flex flex-wrap items-center justify-center gap-x-space-sm gap-y-space-xs text-outline font-mono-ticket-code text-body-sm">
          ${services.map(service => `<span class="hover:text-on-surface-variant transition-colors">${service}</span>`).join('<span class="text-outline-variant font-sans" aria-hidden="true">·</span>')}
        </div>
      </div>
    </footer>`;
}
