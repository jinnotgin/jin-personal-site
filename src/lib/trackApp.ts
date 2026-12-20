import posthog from 'posthog-js'
import type { App } from '@/data/apps'

export function trackAppOpened(app: App, source: 'tools' | 'home' | 'project') {
	posthog.capture('app_opened', { app_slug: app.slug, app_name: app.name, source })
}
