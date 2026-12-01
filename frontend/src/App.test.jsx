
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import api from './api'

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn()
  }
}))

describe('OpsPulse App', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('displays the login screen', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText('Work email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })

  it('opens the registration screen', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByRole('heading', { name: 'Create your workspace' })).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
  })

  it('switches back to the login screen', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Create account' }))
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('loads incidents on the dashboard', async () => {
    localStorage.setItem('opspulse_token', 'test-token')
    localStorage.setItem('opspulse_user', JSON.stringify({
      name: 'Test Admin',
      role: 'ADMIN'
    }))

    api.get.mockResolvedValue({
      data: [{
        id: 1,
        title: 'Payment API failure',
        description: 'Payment service is unavailable',
        priority: 'HIGH',
        status: 'OPEN',
        reporterName: 'Test Employee',
        assigneeName: null,
        createdAt: new Date().toISOString()
      }]
    })

    render(<App />)

    expect(await screen.findByText('Payment API failure')).toBeInTheDocument()
    expect(screen.getByText('Test Admin')).toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/incidents')
  })

  it('searches incidents by title', async () => {
    localStorage.setItem('opspulse_token', 'test-token')
    localStorage.setItem('opspulse_user', JSON.stringify({
      name: 'Test Admin',
      role: 'ADMIN'
    }))

    api.get.mockResolvedValue({
      data: [
        {
          id: 1,
          title: 'Payment API failure',
          description: 'Payment service issue',
          priority: 'HIGH',
          status: 'OPEN',
          reporterName: 'Employee',
          assigneeName: null,
          createdAt: new Date().toISOString()
        },
        {
          id: 2,
          title: 'Database connection issue',
          description: 'Database is unavailable',
          priority: 'MEDIUM',
          status: 'OPEN',
          reporterName: 'Employee',
          assigneeName: null,
          createdAt: new Date().toISOString()
        }
      ]
    })

    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByText('Payment API failure')).toBeInTheDocument()
    expect(screen.getByText('Database connection issue')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('Search incidents…'), 'Payment')

    expect(screen.getByText('Payment API failure')).toBeInTheDocument()
    expect(screen.queryByText('Database connection issue')).not.toBeInTheDocument()
  })
})
