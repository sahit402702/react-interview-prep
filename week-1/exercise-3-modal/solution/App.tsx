import React, { useState } from 'react';
import Modal from './Modal';

// ============================================================================
// EXAMPLE: Modal Usage Patterns
// ============================================================================

function App() {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  // ========================================================================
  // Example 1: Confirmation Dialog
  // ========================================================================

  const handleConfirm = () => {
    console.log('Action confirmed!');
    setIsConfirmOpen(false);
  };

  // ========================================================================
  // Example 2: Form Modal
  // ========================================================================

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted!');
    setIsFormOpen(false);
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Modal Component Examples</h1>

      {/* Trigger Buttons */}
      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
        <button onClick={() => setIsConfirmOpen(true)}>
          Open Confirmation Modal
        </button>
        <button onClick={() => setIsFormOpen(true)}>
          Open Form Modal
        </button>
        <button onClick={() => setIsInfoOpen(true)}>
          Open Info Modal (Large)
        </button>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        title="Confirm Delete"
        size="sm"
      >
        <Modal.Body>
          <p>Are you sure you want to delete this item? This action cannot be undone.</p>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-secondary" onClick={() => setIsConfirmOpen(false)}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleConfirm}>
            Delete
          </button>
        </Modal.Footer>
      </Modal>

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title="Create New User"
        size="md"
      >
        <form onSubmit={handleFormSubmit}>
          <Modal.Body>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <label>
                Name:
                <input type="text" placeholder="Enter name" style={{ width: '100%', marginTop: '0.25rem', padding: '0.5rem' }} />
              </label>
              <label>
                Email:
                <input type="email" placeholder="Enter email" style={{ width: '100%', marginTop: '0.25rem', padding: '0.5rem' }} />
              </label>
              <label>
                Role:
                <select style={{ width: '100%', marginTop: '0.25rem', padding: '0.5rem' }}>
                  <option>Developer</option>
                  <option>Designer</option>
                  <option>Manager</option>
                </select>
              </label>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <button type="button" className="btn-secondary" onClick={() => setIsFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create User
            </button>
          </Modal.Footer>
        </form>
      </Modal>

      {/* Info Modal (Large) */}
      <Modal
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
        title="Terms and Conditions"
        size="lg"
      >
        <Modal.Body>
          <h3>1. Introduction</h3>
          <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
          <h3>2. Usage Terms</h3>
          <p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
          <h3>3. Privacy Policy</h3>
          <p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-primary" onClick={() => setIsInfoOpen(false)}>
            I Agree
          </button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default App;
