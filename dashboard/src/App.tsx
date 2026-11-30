import Header from '@/components/Header'
import DataPanel from '@/components/DataPanel'
import HierarchicalPanel from '@/components/HierarchicalPanel'
import KMeansPanel from '@/components/KMeansPanel'
import DbscanPanel from '@/components/DbscanPanel'
import ComparePanel from '@/components/ComparePanel'
import { useDashboard } from '@/store/dashboard'

export default function App() {
  const activeTab = useDashboard((s) => s.activeTab)

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-[1440px] px-6 py-5">
        {activeTab === 'data' && <DataPanel />}
        {activeTab === 'hier' && <HierarchicalPanel />}
        {activeTab === 'kmeans' && <KMeansPanel />}
        {activeTab === 'dbscan' && <DbscanPanel />}
        {activeTab === 'compare' && <ComparePanel />}
      </main>
    </div>
  )
}
