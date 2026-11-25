import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../common/Logo';

export default function PublicFooter() {
  return (
    <footer className="bg-surface-white border-t border-outline py-12 mt-auto">
      <div className="max-w-[1240px] mx-auto px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Brand */}
        <div className="flex flex-col gap-3">
          <Logo to="/" />
          <p className="font-body text-body-sm text-on-surface-muted max-w-sm">
            Complete functional smart queue management platform. Less waiting, smoother service delivery.
          </p>
        </div>

        {/* Platform Quick Links */}
        <div>
          <h4 className="font-label text-label-sm uppercase text-on-surface-muted tracking-wider mb-3 font-semibold">
            Platform
          </h4>
          <ul className="flex flex-col gap-2.5 font-body text-body-sm text-on-surface">
            <li>
              <Link to="/explore" className="hover:text-primary transition-colors">
                Explore Services
              </Link>
            </li>
            <li>
              <Link to="/how-it-works" className="hover:text-primary transition-colors">
                How It Works
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-primary transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-primary transition-colors">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>

        {/* Contacts */}
        <div>
          <h4 className="font-label text-label-sm uppercase text-on-surface-muted tracking-wider mb-3 font-semibold">
            Contact & Support
          </h4>
          <div className="flex flex-col gap-2.5 font-body text-body-sm text-on-surface-muted">
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary">email</span>
              support@smartq.local
            </span>
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary">schedule</span>
              Mon – Fri: 9:00 AM – 6:00 PM
            </span>
            <span className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary">phone</span>
              +91 98765 43210
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="max-w-[1240px] mx-auto px-6 lg:px-8 pt-8 mt-8 border-t border-outline flex flex-col sm:flex-row items-center justify-between text-body-sm text-on-surface-muted gap-4">
        <span>&copy; {new Date().getFullYear()} SmartQ Platform. All rights reserved.</span>
        <div className="flex gap-6">
          <Link to="/about" className="hover:text-primary transition-colors">
            Privacy Policy
          </Link>
          <Link to="/about" className="hover:text-primary transition-colors">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}
