import { useEffect } from 'react'
import { RouterProvider } from 'react-router/dom'
import { installRouteFade } from '@/app/router/route-fade'
import { router } from '@/app/router/router'

function App() {
  useEffect(() => installRouteFade(router), [])

  return <RouterProvider router={router} />
}

export default App
