import { defineAsyncComponent } from 'vue'
import DefaultTheme from 'vitepress/theme'
import { yokPreferencesInjectionKey } from '@yok-ui/core'
import { createDocsPreferences } from './docsPreferences'
import ComponentApiSection from '../components/ComponentApiSection.vue'
import DocDemo from '../components/DocDemo.vue'
import Layout from './Layout.vue'
import { registerAsyncYokComponents } from './yokAsyncComponents'
import '@yok-ui/themes/all.css'
import '@yok-ui/core/styles/base.css'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.provide(yokPreferencesInjectionKey, createDocsPreferences())
    registerAsyncYokComponents(app)

    app.component('ComponentApiSection', ComponentApiSection)
    app.component('DocDemo', DocDemo)
    app.component('ApiReferenceExplorer', defineAsyncComponent(() => import('../components/ApiReferenceExplorer.vue')))
    app.component('ComponentCatalog', defineAsyncComponent(() => import('../components/ComponentCatalog.vue')))
    app.component('IconGallery', defineAsyncComponent(() => import('../components/IconGallery.vue')))
    app.component('LiveExampleMatrix', defineAsyncComponent(() => import('../components/LiveExampleMatrix.vue')))
    app.component('PackageComponents', defineAsyncComponent(() => import('../components/PackageComponents.vue')))
    app.component('ReleaseDashboard', defineAsyncComponent(() => import('../components/ReleaseDashboard.vue')))
    app.component('ReleaseVerification', defineAsyncComponent(() => import('../components/ReleaseVerification.vue')))
    app.component('SourceFileReference', defineAsyncComponent(() => import('../components/SourceFileReference.vue')))
    app.component('ThemeLab', defineAsyncComponent(() => import('../components/ThemeLab.vue')))
    app.component('VerificationDashboard', defineAsyncComponent(() => import('../components/VerificationDashboard.vue')))
    app.component('VersionHistory', defineAsyncComponent(() => import('../components/VersionHistory.vue')))
  }
}
