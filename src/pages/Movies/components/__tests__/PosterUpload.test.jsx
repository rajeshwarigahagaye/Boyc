import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, waitFor } from '@testing-library/react';

vi.mock('../../../../services/api', () => ({
  uploadsAPI: { uploadPoster: vi.fn() },
  getFriendlyApiError: (_error, fallback) => fallback
}));

import { uploadsAPI } from '../../../../services/api';
import ReviewForm from '../ReviewForm';

const chooseFile = (container, file) => {
  fireEvent.change(container.querySelector('#rf-poster-file'), {
    target: { files: [file] }
  });
};

describe('ReviewForm poster upload', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => 'blob:local-poster');
    URL.revokeObjectURL = vi.fn();
  });

  it('previews a valid local image immediately, persists the returned URL, and supports removal', async () => {
    let resolveUpload;
    uploadsAPI.uploadPoster.mockImplementation(() => new Promise((resolve) => {
      resolveUpload = resolve;
    }));
    const { container, getByRole, queryByAltText } = render(<ReviewForm onSubmit={vi.fn()} />);
    chooseFile(container, new File(['image'], 'poster.jpg', { type: 'image/jpeg' }));

    expect(container.querySelector('.image-preview').src).toBe('blob:local-poster');
    expect(uploadsAPI.uploadPoster).toHaveBeenCalledOnce();

    await act(async () => {
      resolveUpload({ data: { imageUrl: 'https://res.cloudinary.com/boyc/poster.jpg' } });
    });
    await waitFor(() => {
      expect(container.querySelector('.image-preview').src).toBe('https://res.cloudinary.com/boyc/poster.jpg');
    });

    fireEvent.click(getByRole('button', { name: 'Remove Image' }));
    expect(queryByAltText('Poster preview')).toBeNull();
    expect(container.querySelector('#rf-imageUrl').value).toBe('');
  });

  it('rejects unsupported formats and images larger than 5 MB before upload', () => {
    const { container, getByRole } = render(<ReviewForm onSubmit={vi.fn()} />);
    chooseFile(container, new File(['image'], 'poster.gif', { type: 'image/gif' }));
    expect(getByRole('alert').textContent).toContain('JPG, PNG, or WEBP');
    expect(uploadsAPI.uploadPoster).not.toHaveBeenCalled();

    chooseFile(container, new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      'large.jpg',
      { type: 'image/jpeg' }
    ));
    expect(getByRole('alert').textContent).toContain('5 MB or smaller');
    expect(uploadsAPI.uploadPoster).not.toHaveBeenCalled();
  });

  it('previews URL posters and handles broken URLs', () => {
    const { container, getByText } = render(<ReviewForm onSubmit={vi.fn()} />);
    const urlField = container.querySelector('#rf-imageUrl');
    fireEvent.change(urlField, { target: { value: 'https://example.com/poster.jpg' } });

    const preview = container.querySelector('.image-preview');
    expect(preview.src).toBe('https://example.com/poster.jpg');
    fireEvent.error(preview);
    expect(getByText('Could not load image — check the URL')).toBeInTheDocument();
  });

  it('reports missing persistent upload configuration instead of showing a success-shaped fallback', async () => {
    uploadsAPI.uploadPoster.mockRejectedValue({
      response: {
        status: 503,
        data: { error: 'Poster uploads are not configured on the server' }
      }
    });
    const { container, findByRole } = render(<ReviewForm onSubmit={vi.fn()} />);
    chooseFile(container, new File(['image'], 'poster.jpg', { type: 'image/jpeg' }));

    expect(await findByRole('alert')).toHaveTextContent('Poster uploads are not configured');
    expect(container.querySelector('.image-preview').src).toBe('blob:local-poster');
  });
});
