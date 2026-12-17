import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, LockKeyhole, Plus, Receipt, Sparkles, Trash2, TrendingUp, Wallet } from 'lucide-react';
import { useApp } from '../../context';
import { api, formatDate, formatMoney, todayInput } from '../../lib/api';
import type { Product } from '../../lib/types';
import { EmptyState, ErrorNotice, InfoNotice, PageLoader } from '../../components/UI';

interface Sale {
  id: string;
  productId: string | null;
  productName: string;
  quantity: number;
  salePriceCents: number;
  costCents: number;
  saleDate: string;
  notes: string;
  createdAt: string;
}

interface Expense {
  id: string;
  title: string;
  amountCents: number;
  category: string;
  expenseDate: string;
  notes: string;
  createdAt: string;
}

const EXPENSE_CATEGORIES = ['Logistics', 'Supplies', 'Packaging', 'Marketing', 'Fees', 'Other'];

export default function SellerFinance() {
  const { user, settings, toast } = useApp();
  const [sales, setSales] = useState<Sale[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [salePrice, setSalePrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [saleDate, setSaleDate] = useState(todayInput());
  const [saleNotes, setSaleNotes] = useState('');
  const [savingSale, setSavingSale] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('Other');
  const [expenseDate, setExpenseDate] = useState(todayInput());
  const [expenseNotes, setExpenseNotes] = useState('');
  const [savingExpense, setSavingExpense] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    Promise.all([
      api<{ sales: Sale[] }>('/api/seller/sales'),
      api<{ expenses: Expense[] }>('/api/seller/expenses'),
      api<{ products: Product[] }>('/api/seller/products'),
    ])
      .then(([salesResult, expenseResult, productResult]) => {
        setSales(salesResult.sales);
        setExpenses(expenseResult.expenses);
        setProducts(productResult.products);
      })
      .catch((err) => setError(err.message || 'Could not load financial records.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.isPremium) load();
    else setLoading(false);
  }, [user?.isPremium]);

  const selectProduct = (value: string) => {
    setProductId(value);
    const product = products.find((item) => item.id === value);
    if (product) {
      setProductName(product.name);
      setSalePrice(String(product.priceCents / 100));
    }
  };

  const addSale = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const priceNumber = Number(salePrice);
    const costNumber = Number(costPrice || '0');
    const qty = Number(quantity);
    if (!Number.isFinite(priceNumber) || priceNumber < 0 || !Number.isFinite(costNumber) || costNumber < 0 || !Number.isInteger(qty) || qty < 1) {
      setError('Enter a valid quantity, selling price and product cost.');
      return;
    }
    setSavingSale(true);
    try {
      await api('/api/seller/sales', {
        method: 'POST',
        json: {
          productId: productId || null,
          productName,
          quantity: qty,
          salePriceCents: Math.round(priceNumber * 100),
          costCents: Math.round(costNumber * 100),
          saleDate,
          notes: saleNotes,
        },
      });
      setProductId('');
      setProductName('');
      setQuantity('1');
      setSalePrice('');
      setCostPrice('');
      setSaleNotes('');
      setSaleDate(todayInput());
      toast('success', 'Sale record added.');
      load();
    } catch (err: any) {
      setError(err.message || 'Could not add the sale record.');
    } finally {
      setSavingSale(false);
    }
  };

  const addExpense = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const amountNumber = Number(expenseAmount);
    if (!Number.isFinite(amountNumber) || amountNumber <= 0) {
      setError('Enter a valid expense amount.');
      return;
    }
    setSavingExpense(true);
    try {
      await api('/api/seller/expenses', {
        method: 'POST',
        json: {
          title: expenseTitle,
          amountCents: Math.round(amountNumber * 100),
          category: expenseCategory,
          expenseDate,
          notes: expenseNotes,
        },
      });
      setExpenseTitle('');
      setExpenseAmount('');
      setExpenseCategory('Other');
      setExpenseNotes('');
      setExpenseDate(todayInput());
      toast('success', 'Expense added.');
      load();
    } catch (err: any) {
      setError(err.message || 'Could not add the expense.');
    } finally {
      setSavingExpense(false);
    }
  };

  const deleteSale = async (sale: Sale) => {
    if (!window.confirm(`Delete the sale record for “${sale.productName}”?`)) return;
    try {
      await api(`/api/seller/sales/${sale.id}`, { method: 'DELETE' });
      setSales((list) => list.filter((item) => item.id !== sale.id));
      toast('success', 'Sale record removed.');
    } catch (err: any) {
      toast('error', err.message || 'Could not remove the record.');
    }
  };

  const deleteExpense = async (expense: Expense) => {
    if (!window.confirm(`Delete the expense “${expense.title}”?`)) return;
    try {
      await api(`/api/seller/expenses/${expense.id}`, { method: 'DELETE' });
      setExpenses((list) => list.filter((item) => item.id !== expense.id));
      toast('success', 'Expense removed.');
    } catch (err: any) {
      toast('error', err.message || 'Could not remove the expense.');
    }
  };

  if (!user?.isPremium) {
    return (
      <div className="dash-page">
        <div className="dash-heading">
          <div>
            <span className="eyebrow">Sales & expenses</span>
            <h1>Financial tracking for your store</h1>
            <p>Record completed sales, product costs and other expenses to estimate your profit.</p>
          </div>
        </div>
        <section className="premium-locked card">
          <span className="premium-locked-icon"><LockKeyhole size={28} /></span>
          <span className="eyebrow eyebrow-small">Premium feature</span>
          <h2>Unlock financial tracking and AI Insights</h2>
          <p>
            Your basic dashboard stays free. Premium adds manual sales records, expense tracking, profit estimates,
            period comparisons and plain-language recommendations based on your own data.
          </p>
          <div className="premium-feature-grid">
            <div><Wallet size={19} /><span>Record sales & expenses</span></div>
            <div><Calculator size={19} /><span>Estimated profit = revenue − costs − expenses</span></div>
            <div><TrendingUp size={19} /><span>Compare this period with the previous one</span></div>
            <div><Sparkles size={19} /><span>AI-assisted recommendations from your data</span></div>
          </div>
          <Link to="/seller/insights" className="btn btn-accent btn-lg">Open Premium preview <ArrowRight size={17} /></Link>
          <span className="field-hint">Preview upgrade — no charge is made. Pricing is not final.</span>
        </section>
      </div>
    );
  }

  if (loading) return <PageLoader label="Loading financial records…" />;

  const revenue = sales.reduce((sum, sale) => sum + sale.salePriceCents * sale.quantity, 0);
  const costs = sales.reduce((sum, sale) => sum + sale.costCents * sale.quantity, 0);
  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amountCents, 0);
  const profit = revenue - costs - totalExpenses;

  return (
    <div className="dash-page">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">Sales & expenses</span>
          <h1>Private financial records</h1>
          <p>Only you can see these records. AutoStore uses them to calculate estimates for your store.</p>
        </div>
        <Link to="/seller/insights" className="btn btn-secondary"><Sparkles size={16} /> View AI Insights</Link>
      </div>

      <InfoNotice>
        Because sales happen outside AutoStore, these figures come from records you enter. They are estimates, not confirmed platform sales. Views and enquiries are never counted as sales.
      </InfoNotice>
      <ErrorNotice message={error} />

      <div className="finance-summary-grid">
        <div className="stat-card">
          <span className="stat-label">Recorded revenue</span>
          <strong>{formatMoney(revenue, settings.currency)}</strong>
          <small>{sales.reduce((sum, sale) => sum + sale.quantity, 0)} unit(s) recorded</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">Product costs</span>
          <strong>{formatMoney(costs, settings.currency)}</strong>
          <small>Acquisition cost of sold items</small>
        </div>
        <div className="stat-card">
          <span className="stat-label">Other expenses</span>
          <strong>{formatMoney(totalExpenses, settings.currency)}</strong>
          <small>{expenses.length} expense record{expenses.length === 1 ? '' : 's'}</small>
        </div>
        <div className="stat-card stat-highlight">
          <span className="stat-label">Estimated profit</span>
          <strong>{formatMoney(profit, settings.currency)}</strong>
          <small>Revenue − product costs − expenses</small>
        </div>
      </div>

      <div className="finance-forms-grid">
        <form className="card panel stack-form" onSubmit={addSale}>
          <div className="panel-head">
            <div>
              <h2><Receipt size={19} /> Record a completed sale</h2>
              <p>Add a sale that you completed outside AutoStore.</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="sale-product">Link to a listing (optional)</label>
            <select id="sale-product" className="select" value={productId} onChange={(event) => selectProduct(event.target.value)}>
              <option value="">Other / offline sale</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sale-name">Product name</label>
            <input id="sale-name" className="input" value={productName} onChange={(event) => setProductName(event.target.value)} placeholder="What did you sell?" required maxLength={120} />
          </div>
          <div className="form-grid three">
            <div className="field">
              <label htmlFor="sale-qty">Quantity</label>
              <input id="sale-qty" className="input" type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="sale-price">Selling price ({settings.currency})</label>
              <input id="sale-price" className="input" type="number" min="0" step="0.01" value={salePrice} onChange={(event) => setSalePrice(event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="sale-cost">Product cost ({settings.currency})</label>
              <input id="sale-cost" className="input" type="number" min="0" step="0.01" value={costPrice} onChange={(event) => setCostPrice(event.target.value)} placeholder="0.00" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="sale-date">Sale date</label>
            <input id="sale-date" className="input" type="date" value={saleDate} max={todayInput()} onChange={(event) => setSaleDate(event.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="sale-notes">Notes (optional)</label>
            <input id="sale-notes" className="input" value={saleNotes} onChange={(event) => setSaleNotes(event.target.value)} placeholder="e.g. Delivered by courier, paid by transfer" maxLength={500} />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={savingSale}><Plus size={16} /> {savingSale ? 'Adding…' : 'Add sale record'}</button>
          </div>
        </form>

        <form className="card panel stack-form" onSubmit={addExpense}>
          <div className="panel-head">
            <div>
              <h2><Wallet size={19} /> Record an expense</h2>
              <p>Delivery, packaging, marketing and other store costs.</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="expense-title">Expense title</label>
            <input id="expense-title" className="input" value={expenseTitle} onChange={(event) => setExpenseTitle(event.target.value)} placeholder="e.g. Courier delivery" required maxLength={120} />
          </div>
          <div className="form-grid two">
            <div className="field">
              <label htmlFor="expense-amount">Amount ({settings.currency})</label>
              <input id="expense-amount" className="input" type="number" min="0.01" step="0.01" value={expenseAmount} onChange={(event) => setExpenseAmount(event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="expense-category">Category</label>
              <select id="expense-category" className="select" value={expenseCategory} onChange={(event) => setExpenseCategory(event.target.value)}>
                {EXPENSE_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="expense-date">Expense date</label>
            <input id="expense-date" className="input" type="date" value={expenseDate} max={todayInput()} onChange={(event) => setExpenseDate(event.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="expense-notes">Notes (optional)</label>
            <input id="expense-notes" className="input" value={expenseNotes} onChange={(event) => setExpenseNotes(event.target.value)} placeholder="What was this for?" maxLength={500} />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={savingExpense}><Plus size={16} /> {savingExpense ? 'Adding…' : 'Add expense'}</button>
          </div>
        </form>
      </div>

      <div className="finance-lists-grid">
        <section className="card panel">
          <div className="panel-head">
            <div>
              <h2>Sales records</h2>
              <p>{sales.length} recorded sale{sales.length === 1 ? '' : 's'}</p>
            </div>
          </div>
          {sales.length ? (
            <div className="table-wrap flush">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Sale</th>
                    <th>Cost</th>
                    <th>Est. profit</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((sale) => (
                    <tr key={sale.id}>
                      <td>{formatDate(sale.saleDate)}</td>
                      <td>
                        <strong>{sale.productName}</strong>
                        {sale.notes ? <small className="table-note">{sale.notes}</small> : null}
                      </td>
                      <td>{sale.quantity}</td>
                      <td>{formatMoney(sale.salePriceCents, settings.currency)}</td>
                      <td>{formatMoney(sale.costCents, settings.currency)}</td>
                      <td><strong>{formatMoney((sale.salePriceCents - sale.costCents) * sale.quantity, settings.currency)}</strong></td>
                      <td><button type="button" className="icon-btn danger" onClick={() => void deleteSale(sale)} title="Delete sale"><Trash2 size={15} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<Receipt size={24} />} title="No sales recorded yet">
              Add completed sales above so your profit estimate and AI Insights become useful.
            </EmptyState>
          )}
        </section>

        <section className="card panel">
          <div className="panel-head">
            <div>
              <h2>Expense records</h2>
              <p>{expenses.length} recorded expense{expenses.length === 1 ? '' : 's'}</p>
            </div>
          </div>
          {expenses.length ? (
            <div className="table-wrap flush">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Expense</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr key={expense.id}>
                      <td>{formatDate(expense.expenseDate)}</td>
                      <td>
                        <strong>{expense.title}</strong>
                        {expense.notes ? <small className="table-note">{expense.notes}</small> : null}
                      </td>
                      <td>{expense.category}</td>
                      <td><strong>{formatMoney(expense.amountCents, settings.currency)}</strong></td>
                      <td><button type="button" className="icon-btn danger" onClick={() => void deleteExpense(expense)} title="Delete expense"><Trash2 size={15} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={<Wallet size={24} />} title="No expenses recorded yet">
              Add delivery, packaging or marketing costs to see a more accurate profit estimate.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
