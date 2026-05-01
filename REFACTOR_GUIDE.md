# Button Refactor - Implementation Guide

## Struktur Baru

```
src/
├── components/
│   ├── Button.tsx          # Reusable button component
│   ├── Modal.tsx           # Reusable modal component
│   └── index.ts
├── hooks/
│   ├── useCommon.ts        # Modal, Form, Filter hooks
│   ├── usePageLogic.ts     # Payment, Confirmation, Tab hooks
│   └── index.ts
├── services/
│   ├── export.ts           # Export service (Excel, PDF, JSON)
│   └── (existing APIs)
└── pages/
    ├── SalesReport.tsx     # Refactored example
    ├── AP.tsx              # Refactored example
    └── (other pages)
```

## Key Improvements

### 1. Reusable Button Component
```tsx
import { Button } from '../components/Button';

// Usage
<Button variant="accent" size="md" onClick={handleClick} loading={isLoading}>
  📊 EXPORT
</Button>
```

Variants: `primary | secondary | accent | danger | action`
Sizes: `sm | md | lg`

### 2. Common Hooks
```tsx
import { useModal, useForm, useFilter } from '../hooks/useCommon';
import { usePaymentProcess, useTab } from '../hooks/usePageLogic';

// Modal management
const modal = useModal();
modal.open();
modal.close();

// Form handling
const { values, handleChange, reset, errors } = useForm(initialState);

// Payment flow
const { payAmount, processPayment, isProcessing } = usePaymentProcess();
```

### 3. Export Service
```tsx
import { exportService } from '../services/export';

// Export to Excel
exportService.toExcel(data, 'filename');

// Export to PDF
exportService.toPDF('filename');

// Export to JSON
exportService.toJSON(data, 'filename');
```

### 4. Reusable Modal
```tsx
import { Modal } from '../components/Modal';

<Modal
  isOpen={modal.isOpen}
  onClose={modal.close}
  onConfirm={handleSave}
  title="Form Title"
  variant="danger"
  isLoading={isSaving}
>
  {/* Content */}
</Modal>
```

## Migration Checklist

- [x] Create Button component
- [x] Create Modal component  
- [x] Create common hooks
- [x] Create page logic hooks
- [x] Create export service
- [x] Refactor SalesReport (export handler example)
- [ ] Refactor AP (modal + payment logic example)
- [ ] Refactor JobReport (export handler)
- [ ] Refactor PettyCash (form + deletion logic)
- [ ] Refactor ShipmentView (CRUD operations)
- [ ] Refactor DriverDispatch (complex assignment logic)
- [ ] Refactor Settings (backup/restore handlers)
- [ ] Build & test all pages
- [ ] Fix remaining button handlers

## Best Practices Applied

1. **Separation of Concerns**
   - UI logic → Components (Button, Modal)
   - Page logic → Hooks (usePaymentProcess, useForm)
   - Business logic → Services (exportService, APIs)

2. **DRY Principle**
   - Reusable components reduce duplication
   - Common hooks extract repeated patterns
   - Services centralize business logic

3. **Naming Conventions**
   - Components: PascalCase (Button, Modal)
   - Hooks: camelCase with 'use' prefix (useModal, useForm)
   - Services: camelCase (exportService)

4. **Type Safety**
   - Props interfaces defined (ButtonProps, ModalProps)
   - Function signatures clear and documented

5. **Error Handling**
   - Try-catch blocks in handlers
   - User feedback via alerts/toasts
   - Loading states prevent double submission

## Next Steps

1. Complete AP.tsx refactor with new Modal + Payment hooks
2. Add export handlers to JobReport, SalesReport  
3. Extract form logic in PettyCash using useForm hook
4. Test all refactored pages
5. Create CSS styles for Button variants if needed
6. Document component props in Storybook (optional)
