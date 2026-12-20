import { expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BulletPointsRewrite from '../components/results/BulletPointsRewrite'

test('only verified rewrites are rendered and copy excludes optional metric questions', async () => {
  const user = userEvent.setup()
  const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  render(<BulletPointsRewrite bulletPoints={[
    { original: 'Reviewed reports.', improved: 'Reviewed 100 reports.' },
    { original: 'Built APIs.', improved: 'Built 100 APIs.', sourceId: 'line-2', verificationStatus: 'rejected' },
    { original: 'Reviewed reports.', improved: 'Evaluated reports.', sourceId: 'line-1',
      verificationStatus: 'verified', metricSuggestions: ['Can you verify the number of reports?'] }
  ]} />)
  expect(screen.queryByText('Reviewed 100 reports.')).not.toBeInTheDocument()
  expect(screen.queryByText('Built 100 APIs.')).not.toBeInTheDocument()
  expect(screen.getByText('Can you verify the number of reports?')).toBeVisible()
  expect(screen.getAllByRole('button', { name: 'Copy' })).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Copy' }))
  expect(write).toHaveBeenCalledExactlyOnceWith('Evaluated reports.')
})

test('clipboard failure leaves the verified rewrite visible and communicates the failure', async () => {
  const user = userEvent.setup()
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Clipboard unavailable'))
  render(<BulletPointsRewrite bulletPoints={[{
    original: 'Reviewed reports.', improved: 'Evaluated reports.', sourceId: 'line-1',
    verificationStatus: 'verified', metricSuggestions: []
  }]} />)
  await user.click(screen.getByRole('button', { name: 'Copy' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Could not copy.')
  expect(screen.getByText('Evaluated reports.')).toBeVisible()
  expect(screen.queryByText('Copied!')).not.toBeInTheDocument()
})
