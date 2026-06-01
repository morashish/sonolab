# Sono Cath Lab Workshop - Conference Registration

A modern Next.js application for conference registration with UPI and IMPS payment options.

## Features

- Modern, responsive UI with Tailwind CSS
- Conference registration form with all required fields
- UPI payment option with QR code and UPI ID
- IMPS/NEFT/RTGS payment option with bank details
- Payment confirmation flow
- Success page with confirmation details
- Mobile-friendly design

## Conference Details

- **Event:** Sono Cath Lab Workshop
- **Date:** July 4 - 5, 2026
- **Venue:** Apollo Hospital, Sarita Vihar, New Delhi
- **Fee:** ₹10,000 + 18% GST = ₹11,800

## Setup Instructions

### Prerequisites

- Node.js 18+ installed

### Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

### Build for Production

```bash
npm run build
npm start
```

## Form Fields

- Full Name
- Email
- Mobile Number
- Age
- Sex
- Address
- Organisation
- Designation
- Hotel Stay (Yes/No)

## Payment Flow

1. User fills out the registration form
2. On submission, registration is saved and user is redirected to payment page
3. User sees UPI and IMPS payment details
4. User makes payment via UPI or IMPS
5. User confirms payment by clicking "I Have Made the Payment"
6. User is redirected to success page

## Payment Details

### UPI Payment
- UPI ID: avatarconference@upi
- QR Code: Displayed on payment page

### IMPS/NEFT/RTGS
- Account Number: 123456789012
- IFSC Code: SBIN0001234
- Account Holder: AVATAR Conference Account
- Amount: ₹11,800

**Note:** Update these payment details in `app/payment/page.tsx` with your actual payment information.

## Tech Stack

- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- Lucide React (icons)

## Important Notes

- This is a demo application. In production, you should:
  - Add database integration to store registration data
  - Implement actual payment verification
  - Add email notifications
  - Implement proper authentication
  - Add rate limiting
  - Set up proper logging
  - Update payment details with your actual UPI ID and bank account details
  - Add QR code generation for UPI payments

## Customization

To customize the payment details, edit the following variables in `app/payment/page.tsx`:
- `upiId`: Your UPI ID
- `accountNumber`: Your bank account number
- `ifscCode`: Your bank IFSC code
- `accountHolder`: Account holder name
- `amount`: Payment amount

## License

This project is for the Sono Cath Lab Workshop conference.
