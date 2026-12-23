<script setup lang="ts">
import { apps } from '@/data/apps'
import { trackAppOpened } from '@/lib/trackApp'
</script>

<template>
	<ul class="app-row">
		<li v-for="app in apps" :key="app.slug">
			<a
				:href="app.url"
				target="_blank"
				rel="noopener"
				class="app"
				@click="trackAppOpened(app, 'home')"
			>
				<img :src="app.icon" alt="" width="72" height="72" class="app-icon" />
				<span class="text">
					<span class="name">{{ app.name }}</span>
					<span class="task">{{ app.task }}</span>
				</span>
			</a>
		</li>
	</ul>
</template>

<style scoped>
.app-row {
	display: grid;
	grid-auto-flow: column;
	grid-auto-columns: minmax(0, 1fr);
	gap: 2rem 1.5rem;
	margin: 0;
	padding: 0;
	list-style: none;
}
.app {
	display: block;
	color: var(--color-ink);
	text-decoration: none;
}
.app-icon {
	width: clamp(4.5rem, 6.4vw, 6.5rem);
	height: auto;
	aspect-ratio: 1;
	margin-bottom: 0.8rem;
	transition: transform 0.28s var(--ease-out-quint);
}
.app:hover .app-icon,
.app:focus-visible .app-icon {
	transform: translateY(-0.3rem);
}
.name,
.task {
	display: block;
	line-height: 1.35;
}
.name {
	font-weight: 700;
}
.app:hover .name {
	color: var(--color-moss-deep);
}
.task {
	margin-top: 0.2rem;
	font-size: var(--text-sm);
	color: var(--color-ink-soft);
}

@media (max-width: 1000px) {
	.app-row {
		grid-auto-flow: row;
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
}
@media (max-width: 620px) {
	.app-row {
		grid-template-columns: 1fr;
		gap: 1.1rem;
	}
	.app {
		display: flex;
		align-items: center;
		gap: 0.9rem;
	}
	.app-icon {
		flex: none;
		width: 3.25rem;
		margin: 0;
	}
	.task {
		margin-top: 0;
	}
}
</style>
