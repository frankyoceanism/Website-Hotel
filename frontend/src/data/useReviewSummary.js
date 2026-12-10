import { useState, useEffect } from 'react'
import { api } from '../api.js'

let cache = null

export function useReviewSummary() {
  const [data, setData] = useState(cache)
  const [loading, setLoading] = useState(cache === null)

  useEffect(() => {
    let mounted = true
    // If cache already present, no need to refetch in this call? We still refresh in background.
    const run = async () => {
      try {
        const res = await api.getReviewsSummary()
        if (mounted) {
          if (res.ok) {
            const next = {
              overallRating: res.overallRating,
              totalReviews: res.totalReviews,
              starDistribution: res.starDistribution,
              categoryAverages: res.categoryAverages
            }
            cache = next
            setData(next)
          }
        }
      } catch {
        // ignore errors
      } finally {
        if (mounted) setLoading(false)
      }
    }
    run()
    return () => { mounted = false }
  }, [])

  return { data, loading }
}