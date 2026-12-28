import { hindi } from "./language";
const words = `
Expires through|इस तारीख तक समाप्त
Clear filters|फ़िल्टर हटाएँ
Outstanding balance|बकाया शेष
Refill due|दोबारा दवा का समय
Confirm money already received via|प्राप्त भुगतान का माध्यम जाँचें
Verify patient ID|रोगी आईडी जाँचें
Balance will remain unpaid.|शेष राशि बकाया रहेगी।
Match the reviewed medicines and quantities.|जाँची गई दवाएँ और मात्राएँ मिलाएँ।
Enter a positive whole quantity.|धनात्मक पूर्ण संख्या दर्ज करें।
Insufficient available stock. Check inventory.|पर्याप्त स्टॉक नहीं है। भंडार जाँचें।
Enter the 24-character ID from the patient portal.|रोगी पोर्टल की 24 अक्षर वाली आईडी दर्ज करें।
Enter a cash portion greater than zero and less than the total.|नकद राशि शून्य से अधिक और कुल राशि से कम रखें।
Stock changed. Check the held bill.|स्टॉक बदल गया है। रोका गया बिल जाँचें।
Check current prices and payment before checkout|बिक्री से पहले वर्तमान मूल्य और भुगतान जाँचें
Pharmacy photos · public HTTPS URLs|फार्मेसी फ़ोटो · सार्वजनिक HTTPS लिंक
Testimonials · approved quotes only|प्रतिक्रिया · केवल स्वीकृत कथन
Use Record purchase for supplier deliveries.|आपूर्तिकर्ता की डिलीवरी के लिए खरीद दर्ज करें।
Record a payment already made outside the app.|पहले किए गए भुगतान को दर्ज करें।
No transactions in this period.|इस अवधि में कोई लेनदेन नहीं हुआ।
Issue reset code?|रीसेट कोड दें?
Issue a reset code?|रीसेट कोड दें?
Unclassified GST|अवर्गीकृत GST

Home|मुखपृष्ठ
Dashboard|डैशबोर्ड
Workspace|कार्यस्थल
Transactions|लेनदेन
Communication|संपर्क
Medicines|दवाएँ
Inventory|भंडार
Suppliers|आपूर्तिकर्ता
Staff|कर्मचारी
Patient requests|रोगी अनुरोध
Operations|संचालन
Billing|बिलिंग
Sales history|बिक्री इतिहास
Reports|रिपोर्ट
Enquiries|पूछताछ
Website settings|वेबसाइट सेटिंग
Public website|सार्वजनिक वेबसाइट
Administrator|प्रशासक
Pharmacist|फार्मासिस्ट
Pharmacy overview|फार्मेसी का विवरण
Pharmacist overview|फार्मासिस्ट का विवरण
New sale|नई बिक्री
Available units|उपलब्ध इकाइयाँ
Inventory value|भंडार मूल्य
Open enquiries|लंबित पूछताछ
Stock alerts|स्टॉक सूचना
Low stock|कम स्टॉक
Expires within 30 days|30 दिनों में समाप्त
Expired batches|समाप्त बैच
All clear|सब ठीक है
Inventory →|भंडार →
Recent sales|हाल की बिक्री
View all →|सभी देखें →
Net revenue|शुद्ध आय
Total|कुल
Quick actions|त्वरित कार्य
Find a medicine|दवा खोजें
Receive a batch|बैच प्राप्त करें
My account|मेरा खाता
My pharmacy|मेरी फार्मेसी
My profile|मेरी प्रोफ़ाइल
Account email|खाते का ईमेल
Account recovery|खाता पुनर्प्राप्ति
Password|पासवर्ड
password|पासवर्ड
Current password|मौजूदा पासवर्ड
New password|नया पासवर्ड
New password (12+ characters)|नया पासवर्ड (कम से कम 12 अक्षर)
Initial password (12+ characters)|प्रारंभिक पासवर्ड (कम से कम 12 अक्षर)
Change password|पासवर्ड बदलें
Forgot your password?|पासवर्ड भूल गए?
Staff login|कर्मचारी लॉगिन
Staff access|कर्मचारी प्रवेश
Use your administrator or pharmacist account. For password help, contact your administrator.|प्रशासक या फार्मासिस्ट खाते से प्रवेश करें। पासवर्ड के लिए प्रशासक से संपर्क करें।
Patient portal|रोगी पोर्टल
Patient sign in|रोगी लॉगिन
Patient ID ·|रोगी आईडी ·
Show this ID at checkout to link your purchase.|खरीद जोड़ने के लिए बिल बनवाते समय यह आईडी दिखाएँ।
Create account|खाता बनाएँ
Create patient account|रोगी खाता बनाएँ
Register|पंजीकरण
Sign in|लॉगिन
Sign out|लॉग आउट
Back to sign in|लॉगिन पर वापस
Back to login|लॉगिन पर वापस
Name|नाम
Email|ईमेल
Phone|फ़ोन
Address|पता
Save profile|प्रोफ़ाइल सहेजें
Profile photo|प्रोफ़ाइल चित्र
Photo updated|चित्र बदला गया
Notifications ·|सूचनाएँ ·
Mark read|पढ़ा चिह्नित करें
Mark unread|अपठित करें
You're up to date.|कोई नई सूचना नहीं।
unread|अपठित
Checking session…|सत्र जाँचा जा रहा है…
Prescription review|पर्चे की जाँच
Prescription images|पर्चे की तस्वीरें
Use fictional examples only. Up to five images, 4 MB each. Each image creates a separate request.|केवल काल्पनिक उदाहरण भेजें। अधिकतम पाँच चित्र, प्रत्येक 4 MB तक। हर चित्र का अलग अनुरोध बनेगा।
Send for review|जाँच के लिए भेजें
Download image|चित्र डाउनलोड करें
Requests|अनुरोध
No requests yet.|अभी कोई अनुरोध नहीं।
Purchases|खरीद
Medicine or invoice|दवा या बिल
Download statement|विवरण डाउनलोड करें
Refill reminder|दोबारा दवा लेने का रिमाइंडर
Save reminder|रिमाइंडर सहेजें
Request refill|दोबारा दवा माँगें
Prescription|पर्चा
Refill|दोबारा दवा
Submitted|भेजा गया
Pending|लंबित
Approved|स्वीकृत
Declined|अस्वीकृत
Ready for pickup|लेने के लिए तैयार
Dispensed|दवा दी गई
Settled|भुगतान पूरा
Due|बकाया
Returned|वापसी
Invoice PDF|बिल पीडीएफ
Reason|कारण
Reason ·|कारण ·
Status|स्थिति
From|से
Through|तक
All|सभी
Today|आज
Last|पिछले
days|दिन
Date|तारीख
Month|माह
Daily|दैनिक
Monthly|मासिक
Period|अवधि
Custom dates|चुनी हुई तिथियाँ
Add|जोड़ें
Edit|संपादन
Save|सहेजें
Saving…|सहेज रहे हैं…
Cancel|रद्द करें
Close|बंद करें
Retry|पुनः प्रयास
Confirm|पुष्टि करें
Dismiss|हटाएँ
Show|दिखाएँ
Hide|छिपाएँ
Loading…|लोड हो रहा है…
Loading|लोड हो रहा है
Refresh|रीफ़्रेश
Search|खोजें
Search records…|रिकॉर्ड खोजें…
Search records|रिकॉर्ड खोजें
Search workspace|कार्यस्थल खोजें
Find a page or medicine|पेज या दवा खोजें
Sort by|क्रम चुनें
Sort records|रिकॉर्ड क्रम
Reverse order|उल्टा क्रम
Next|अगला
Previous|पिछला
Select…|चुनें…
Action|कार्य
Actions|कार्य
No records yet.|अभी कोई रिकॉर्ड नहीं।
No matching records.|कोई रिकॉर्ड नहीं मिला।
No matching purchases.|कोई खरीद नहीं मिली।
Changes saved|बदलाव सहेजे गए
Complete all required fields.|सभी ज़रूरी फ़ील्ड भरें।
Medicine|दवा
Medicine name|दवा का नाम
Add medicine|दवा जोड़ें
Edit medicine|दवा बदलें
Manage the public medicine catalog.|सार्वजनिक दवा सूची प्रबंधित करें।
Form|रूप
Strength|क्षमता
Manufacturer|निर्माता
Category|श्रेणी
All categories|सभी श्रेणियाँ
Rack|रैक
Shelf|शेल्फ
Location|स्थान
Minimum|न्यूनतम
Minimum units|न्यूनतम इकाइयाँ
HSN code|HSN कोड
Selling price|बिक्री मूल्य
Description|विवरण
Image URL (HTTPS)|चित्र लिंक (HTTPS)
Price|मूल्य
Unpriced|मूल्य उपलब्ध नहीं
Upload photo|चित्र अपलोड करें
Archive|संग्रहित करें
Archive medicine?|दवा संग्रहित करें?
Batch|बैच
Batch number|बैच संख्या
Batch scanner|बैच स्कैनर
Scan or type batch number|बैच संख्या स्कैन करें या लिखें
Barcode or QR photo|बारकोड या QR चित्र
Barcode label|बारकोड लेबल
Add batch|बैच जोड़ें
Batches|बैच
Expiry|समाप्ति
Expiry date|समाप्ति तिथि
Expiry dates use UTC. Upcoming alerts cover the next 30 days.|समाप्ति तिथियाँ UTC में हैं। अगले 30 दिनों की सूचना दिखाई गई है।
Expired|समाप्त
Expiring soon|जल्द समाप्त
Available|उपलब्ध
Units|इकाइयाँ
Movements|स्टॉक लेनदेन
Adjust|बदलें
Adjust stock|स्टॉक बदलें
Change in units|इकाइयों में बदलाव
Dispose|निपटान
Dispose expired stock|समाप्त स्टॉक का निपटान
Disposal reason|निपटान का कारण
Supplier return|आपूर्तिकर्ता को वापसी
Return to supplier|आपूर्तिकर्ता को लौटाएँ
Return reference|वापसी संदर्भ
Record return|वापसी दर्ज करें
Reorder suggestions|पुनः खरीद सुझाव
Target units per medicine|प्रति दवा लक्ष्य
Bulk catalog import|दवा सूची आयात
Confirm import|आयात की पुष्टि
Drop Excel file here · prices in INR|Excel फ़ाइल यहाँ डालें · मूल्य रुपये में
Supplier|आपूर्तिकर्ता
Supplier name|आपूर्तिकर्ता का नाम
Add supplier|आपूर्तिकर्ता जोड़ें
Edit supplier|आपूर्तिकर्ता बदलें
Archive supplier?|आपूर्तिकर्ता संग्रहित करें?
Purchase orders|खरीद आदेश
New purchase order|नया खरीद आदेश
New order|नया आदेश
Order reference|आदेश संदर्भ
Order PDF|आदेश पीडीएफ
Record purchase|खरीद दर्ज करें
Purchase reference|खरीद संदर्भ
Receive|प्राप्त करें
Received|प्राप्त
Ordered|आदेश दिया गया
Pay supplier|आपूर्तिकर्ता को भुगतान
Record supplier payment|आपूर्तिकर्ता भुगतान दर्ज करें
Attendance|उपस्थिति
Clock in|कार्य शुरू करें
Clock out|कार्य समाप्त करें
Start|शुरुआत
End|समाप्ति
Start a shift?|शिफ्ट शुरू करें?
End this shift?|शिफ्ट समाप्त करें?
Add pharmacist|फार्मासिस्ट जोड़ें
Edit pharmacist|फार्मासिस्ट बदलें
Staff member|कर्मचारी
Permissions|अनुमतियाँ
Role|भूमिका
Active|सक्रिय
Inactive|निष्क्रिय
Activate|सक्रिय करें
Deactivate|निष्क्रिय करें
Issue reset code|रीसेट कोड दें
Request code|कोड माँगें
Reset password|पासवर्ड रीसेट करें
Reset patient password|रोगी पासवर्ड रीसेट करें
Single-use code|एक बार का कोड
Registered email|पंजीकृत ईमेल
Patient|रोगी
Request|अनुरोध
Decision|निर्णय
Approve|स्वीकृत करें
Decline|अस्वीकार करें
Approve request?|अनुरोध स्वीकार करें?
Decline request?|अनुरोध अस्वीकार करें?
Reason for patient|रोगी को कारण बताएँ
Review|जाँच
Reviewed|जाँच पूरी
View prescription|पर्चा देखें
Verify identity and clinical eligibility separately before dispensing.|दवा देने से पहले पहचान और चिकित्सकीय पात्रता अलग से जाँचें।
Prepare pickup|दवा तैयार करें
Mark ready|तैयार चिह्नित करें
Create bill|बिल बनाएँ
Prescription pickup|दवा प्राप्ति
Back to requests|अनुरोधों पर वापस
Add another medicine|एक और दवा जोड़ें
Quick sale|त्वरित बिक्री
Medicine · F2|दवा · F2
Select medicine|दवा चुनें
Add by earliest expiry|पहले समाप्त होने वाला बैच जोड़ें
Hold · F4|रोकें · F4
Resume|फिर खोलें
Discard|हटाएँ
Bill|बिल
F8 to review · Held bills survive refresh until sign out. Stock is not reserved.|जाँच के लिए F8 दबाएँ। रोके गए बिल रीलोड के बाद भी लॉग आउट तक रहेंगे। स्टॉक आरक्षित नहीं है।
Cash register ·|कैश रजिस्टर ·
Open register|रजिस्टर खोलें
Close register|रजिस्टर बंद करें
Opening float|प्रारंभिक नकदी
Counted cash|गिनी गई नकदी
Closed|बंद
Open ·|खुला ·
Tax, payment and patient|कर, भुगतान और रोगी
Supply type|आपूर्ति प्रकार
Intra-state · CGST + SGST|राज्य के अंदर · CGST + SGST
Interstate · IGST|राज्य के बाहर · IGST
Patient ID (optional)|रोगी आईडी (वैकल्पिक)
From patient portal|रोगी पोर्टल से
Payment record|भुगतान विवरण
Unpaid|अवैतनिक
Split payment|मिश्रित भुगतान
Cash (₹)|नकद (₹)
Cash|नकद
Card|कार्ड
Discount %|छूट %
Prices include GST|मूल्य में GST शामिल है
Current sale|वर्तमान बिक्री
Choose a batch to add it to this sale.|बिक्री में जोड़ने के लिए बैच चुनें।
Only priced medicines with available stock appear here.|केवल उपलब्ध स्टॉक और मूल्य वाली दवाएँ यहाँ दिखती हैं।
Review sale|बिक्री जाँचें
Complete sale|बिक्री पूरी करें
Sale recorded|बिक्री दर्ज हुई
Sale details|बिक्री विवरण
Sales|बिक्री
Stock|स्टॉक
Unit cost|प्रति इकाई लागत
Unit price|इकाई मूल्य
Quantity|मात्रा
Balance|शेष
Invoice|बिल
Return|वापसी
Returns|वापसी
Refund|राशि वापसी
Refunds|राशि वापसी
Collect|प्राप्त करें
Remove|हटाएँ
Record payment|भुगतान दर्ज करें
Record refund paid|वापस की गई राशि दर्ज करें
Payment|भुगतान
Payment reference|भुगतान संदर्भ
Amount|राशि
Amount · blank for full balance|राशि · पूरे भुगतान के लिए खाली रखें
Method|तरीका
Reference|संदर्भ
Net|शुद्ध
Net amount|शुद्ध राशि
Gross|सकल
Cost|लागत
Net sales|शुद्ध बिक्री
Net revenue · UTC periods with activity|शुद्ध आय · सक्रिय UTC अवधि
Daily closing ·|दैनिक समापन ·
Sales overview|बिक्री विवरण
Custom dates|चुनी हुई तिथियाँ
Currency|मुद्रा
Monthly profit / loss estimate|मासिक अनुमानित लाभ / हानि
Inventory at cost|लागत पर भंडार
Supplier payments|आपूर्तिकर्ता भुगतान
Recorded expenses|दर्ज खर्च
Expenses|खर्च
Registers|रजिस्टर
Outstanding|बकाया
Disposal|निपटान
Disposal cost|निपटान लागत
Accounts · INR|लेखा · रुपये
Record expense|खर्च दर्ज करें
Note|टिप्पणी
Filter report|रिपोर्ट छाँटें
Export Excel|Excel निर्यात
Download Excel|Excel डाउनलोड
Print / Save PDF|प्रिंट / पीडीएफ सहेजें
Print / PDF|प्रिंट / पीडीएफ
UTC date|UTC तारीख
Recent activity|हाल की गतिविधि
No entries in this range.|इस अवधि में कोई प्रविष्टि नहीं।
No activity|कोई गतिविधि नहीं
No orders in range.|इस अवधि में कोई आदेश नहीं।
No patient requests yet.|अभी कोई रोगी अनुरोध नहीं।
No purchase orders yet.|अभी कोई खरीद आदेश नहीं।
Message|संदेश
Resolve|हल करें
Resolved|हल हुआ
Reopen|फिर खोलें
All enquiries|सभी पूछताछ
Pharmacy name|फार्मेसी नाम
Pharmacy phone|फार्मेसी फ़ोन
Pharmacy pickup address|दवा लेने का पता
Pharmacy opening hours|फार्मेसी का समय
Emergency phone|आपातकालीन फ़ोन
Public pharmacy team profiles|फार्मेसी टीम प्रोफ़ाइल
Add pharmacy team member|फार्मेसी कर्मचारी जोड़ें
Remove profile|प्रोफ़ाइल हटाएँ
Publish changes|बदलाव प्रकाशित करें
(one per line)|एक प्रति पंक्ति
. Settle the original refund separately.|। मूल राशि की वापसी अलग से करें।
12 or more characters|कम से कम 12 अक्षर
80 mm receipt|80 मिमी रसीद
Account report|लेखा रिपोर्ट
Add to sale|बिक्री में जोड़ें
Based on available units only. Check outstanding orders before buying.|उपलब्ध स्टॉक पर आधारित। खरीदने से पहले लंबित आदेश देखें।
CSV for Excel|Excel के लिए CSV
Cancel exchange|बदलाव रद्द करें
Chart period|चार्ट अवधि
Check available stock and prices before dispensing.|दवा देने से पहले स्टॉक और मूल्य जाँचें।
Check date range|तिथियाँ जाँचें
Check sales history before retrying a timed-out sale.|बिक्री दोबारा दर्ज करने से पहले इतिहास जाँचें।
Checkout preview|बिल का पूर्वावलोकन
Close sidebar|मेनू बंद करें
Completed sales will appear here.|पूरी बिक्री यहाँ दिखाई देगी।
Completing this sale deducts stock. The server uses current prices.|बिक्री पूरी होने पर स्टॉक घटेगा। वर्तमान मूल्य लागू होंगे।
Confirm handover to the verified patient. This marks the prescription dispensed.|सत्यापित रोगी को दवा सौंपने की पुष्टि करें। इससे पर्चे पर दवा वितरण दर्ज होगा।
Disposals on selected date ·|चुनी तिथि का निपटान ·
Enquiry status|पूछताछ की स्थिति
Exchange return|वापसी के बदले दें
Excludes GST. INR includes recorded expenses. Returned units stay out of stock. INR includes disposal costs.|GST शामिल नहीं है। रुपये में दर्ज खर्च और निपटान लागत शामिल हैं। लौटाई गई दवा स्टॉक में नहीं जुड़ती।
Expired stock now ·|अवधि समाप्त स्टॉक ·
Extra expense simulation|अनुमानित अतिरिक्त खर्च
Hospital Pharmacy|अस्पताल फार्मेसी
Issue private code|निजी कोड दें
Manage pharmacist access and password requests.|फार्मासिस्ट की अनुमति और पासवर्ड अनुरोध प्रबंधित करें।
Manage the dispensary and check stock before billing.|बिल बनाने से पहले स्टॉक जाँचें।
Medicine rows|दवा पंक्तियाँ
New|नया
No low stock alerts.|स्टॉक की कोई कमी नहीं।
No matching batch. The code must contain the batch number.|बैच नहीं मिला। कोड में बैच संख्या आवश्यक है।
No shifts yet. Clock in to start your first shift.|पहली शिफ्ट शुरू करने के लिए उपस्थिति दर्ज करें।
Paste Excel cells without headings. Use name, strength, form, manufacturer, category, price and optional HTTPS image URL in that order. Up to 100 rows.|Excel से बिना शीर्षक के अधिकतम 100 पंक्तियाँ चिपकाएँ। क्रम है नाम, क्षमता, रूप, निर्माता, श्रेणी, मूल्य और वैकल्पिक HTTPS चित्र लिंक।
Payments are net of cash, UPI or card refunds. Returned goods stay written off. Supplier payments are shown separately from cost of goods sold.|भुगतान में नकद, UPI और कार्ड की वापसी घटाई गई है। लौटा माल अलग रहता है। आपूर्तिकर्ता भुगतान बिक्री लागत से अलग दिखते हैं।
Pharmacist password recovery|फार्मासिस्ट पासवर्ड पुनर्प्राप्ति
Pharmacy logo · PNG, JPEG or WebP|फार्मेसी लोगो · PNG, JPEG या WebP
Print preview|प्रिंट पूर्वावलोकन
Private code|निजी कोड
Private one-time code · expires in 15 minutes|एक बार का निजी कोड · 15 मिनट तक मान्य
Published information is visible on the public website.|प्रकाशित जानकारी वेबसाइट पर सार्वजनिक है।
Receive stock and set medicine prices to start billing.|बिल बनाने से पहले स्टॉक और मूल्य दर्ज करें।
Received ·|प्राप्त ·
Remainder ·|शेष ·
Replacement for|के बदले
Request recovery|खाता वापसी अनुरोध
Request reset|रीसेट अनुरोध
Retry loading the records. If this continues, check that both project folders are from the same release.|रिकॉर्ड फिर लोड करें। समस्या बनी रहने पर दोनों फ़ोल्डर का संस्करण जाँचें।
Revenue is grouped by UTC date and currency.|आय UTC तारीख और मुद्रा के अनुसार है।
Share privately within 15 minutes.|15 मिनट के भीतर निजी तौर पर साझा करें।
Stock changed. Clear cart|स्टॉक बदला है। कार्ट खाली करें
Supplier performance · orders placed in range|आपूर्तिकर्ता प्रदर्शन · अवधि के आदेश
Toggle sidebar|मेनू खोलें या बंद करें
Top medicines by units sold before returns|वापसी से पहले सबसे ज़्यादा बिकी दवाएँ
Use your code|कोड का उपयोग करें
Verify the prescription, medicine, quantity and stock before marking ready. Stock is deducted at checkout.|तैयार चिह्नित करने से पहले पर्चा, दवा, मात्रा और स्टॉक जाँचें। बिल पर स्टॉक घटेगा।
Workspace search|कार्यस्थल खोज
available units|उपलब्ध इकाइयाँ
batches|बैच
could not be displayed.|दिखाया नहीं जा सका।
each|प्रति इकाई
exchanged|बदला गया
of|में से
received (|प्राप्त (
records · Page|रिकॉर्ड · पृष्ठ
returned|वापस
units|इकाइयाँ
units without a recorded cost|इकाइयाँ जिनकी लागत उपलब्ध नहीं है
units ·|इकाइयाँ ·
· Balance|· शेष
· Change dates in Sales overview. Outstanding shows current balances for invoices in range. Negative balances are refunds owed. Supplier returns are valued at cost and require separate settlement.|· बिक्री विवरण में तारीखें बदलें। बकाया चुनी अवधि के बिलों का वर्तमान शेष है। ऋणात्मक शेष राशि वापस करनी है। आपूर्तिकर्ता वापसी का निपटान अलग से करें।
· Counted|· गिनी गई
· Difference|· अंतर
· Expected|· अपेक्षित
· Expires|· समाप्ति
· Order|· आदेश
· Select a bar for details|· विवरण के लिए बार चुनें
· optional|· वैकल्पिक
available|उपलब्ध
out-of-stock|स्टॉक समाप्त
expired|अवधि समाप्त
purchase|खरीद
sale|बिक्री
disposal|निपटान
supplier return|आपूर्तिकर्ता वापसी
services|सेवाएँ
announcements|घोषणाएँ
Professional title|पद
Date|तारीख
Invoice date|बिल की तारीख
Customer ID|ग्राहक आईडी
Due INR|बकाया रुपये
Entry|प्रविष्टि
Value INR|मूल्य रुपये
Loss INR|हानि रुपये
Amount INR|राशि रुपये
Taxable INR|कर योग्य रुपये
Opening INR|शुरुआत रुपये
Closed UTC|समापन UTC
Operator|कर्मचारी
Expected|अपेक्षित
Counted|गिनी गई
Difference|अंतर
GST %|GST %
Discount|छूट
Taxable|कर योग्य
Order|आदेश
Payment|भुगतान
History|इतिहास
Type|प्रकार
Item|वस्तु
Threshold|न्यूनतम
Change|बदलाव
Completed|पूरा
Return recorded|वापसी दर्ज
Activate account?|खाता सक्रिय करें?
Deactivate account?|खाता बंद करें?
Discard held bill?|रोका गया बिल हटाएँ?
Bill held in this tab|इस टैब में बिल रोका गया
Earliest expiry selected|सबसे पहले समाप्त होने वाला बैच चुना गया
This updates the patient portal. It does not dispense medicines or authorize a sale.|पोर्टल में स्थिति बदलेगी। इससे दवा वितरण या बिक्री की अनुमति नहीं मिलती।
This creates one stock batch for the full order. Do not record it again in Inventory.|पूरे आदेश का एक बैच बनेगा। भंडार में दोबारा दर्ज न करें।
Per staff account. Counts INR cash receipts less refunds only. Finish pending sales before closing.|प्रति कर्मचारी केवल रुपये में नकद प्राप्ति और वापसी। बंद करने से पहले बिक्री पूरी करें।
Expenses reduce the daily and monthly result. Enter operating costs only, excluding stock purchases.|खर्च दैनिक और मासिक परिणाम घटाते हैं। केवल संचालन खर्च दर्ज करें। स्टॉक खरीद शामिल न करें।
Add manufacturer|निर्माता जोड़ें
Manufacturers|निर्माता सूची
Unlisted|सूची में नहीं
Inactive|निष्क्रिय
Active|सक्रिय
Contact|संपर्क
Affected invoices|प्रभावित बिल
All targets met.|सभी दवाओं का न्यूनतम स्टॉक पूरा है।
Allow pop-ups to print.|प्रिंट करने के लिए पॉप-अप की अनुमति दें।
Cancel request|अनुरोध रद्द करें
Confirm cancellation|रद्द करने की पुष्टि करें
Cancelled|रद्द
All requests|सभी अनुरोध
Cancellations and rejections|रद्द और अस्वीकृत अनुरोध
Pharmacy|फ़ार्मेसी
Credit applied|जमा राशि समायोजित
Credit limit|उधार सीमा
Customer|ग्राहक
Customer credit and payments|ग्राहक का उधार और भुगतान
Expense corrections|खर्च में सुधार
Correct expense|खर्च सुधारें
Correction history|सुधार का इतिहास
Filter options|विकल्प खोजें
Financial year|वित्तीय वर्ष
Invoice preview|बिल का पूर्वावलोकन
Invoice settings|बिल सेटिंग
Invoice prefix|बिल संख्या का उपसर्ग
Changes apply to future invoices. The sequence continues across prefix changes.|बदलाव नए बिलों पर लागू होंगे। उपसर्ग बदलने पर भी क्रम जारी रहेगा।
Drug licence|औषधि लाइसेंस
Minimum stock less available and ordered units|न्यूनतम स्टॉक में से उपलब्ध और ऑर्डर की गई इकाइयाँ घटाई गई हैं
Next invoice|अगला बिल
No matches|कोई मेल नहीं मिला
Previous value|पिछला विवरण
Settle return|वापसी का निपटान करें
Settlement|निपटान
Supplier refund|आपूर्तिकर्ता से पैसा वापस मिला
Purchase order|खरीद आदेश
Record the full agreed credit once. Leave order blank for a supplier refund.|सहमति की पूरी राशि एक बार दर्ज करें। आपूर्तिकर्ता से पैसा वापस मिलने पर आदेश खाली छोड़ें।
Unlimited|असीमित
Walk-in|बिना खाते वाला ग्राहक
Leave blank for unlimited credit. Enter zero to require payment.|असीमित उधार के लिए खाली छोड़ें। पूरा भुगतान अनिवार्य करने के लिए शून्य डालें।
Payment history|भुगतान का इतिहास
Download statement|विवरण डाउनलोड करें
Recall|वापस मँगाना
Recall batch|बैच की बिक्री रोकें
Release batch|बैच की बिक्री बहाल करें
recalled|बिक्री रोकी गई
recall|बिक्री पर रोक
release|बिक्री बहाल
Storage unavailable|इस टैब में बिल सहेजा नहीं जा सका।
Customer credit limit exceeded. Collect payment or review the limit.|उधार सीमा पार हो गई। भुगतान लें या सीमा जाँचें।
Missing, expired, recalled or insufficient stock.|स्टॉक उपलब्ध नहीं है, कम है, बिक्री रोकी गई है या अवधि समाप्त हो गई है।
Request unavailable or already closed.|अनुरोध अनुपलब्ध है या पहले ही बंद हो चुका है।
Batch status changed. Refresh.|बैच की स्थिति बदल गई है। पृष्ठ फिर खोलें।
Expense changed. Refresh before editing.|खर्च बदल गया है। संपादन से पहले पृष्ठ फिर खोलें।
Check supplier, reference and order balance.|आपूर्तिकर्ता, संदर्भ और बकाया जाँचें।
Check the return and settlement status.|वापसी और निपटान की स्थिति जाँचें।
Check patient record|रोगी का रिकॉर्ड जाँचें
Reviewed|समीक्षा पूरी हुई
Refund owed|वापस देय राशि
Net|शुद्ध राशि
Skip to content|सीधे सामग्री पर जाएँ
Unable to connect to the pharmacy. Please try again.|फ़ार्मेसी से संपर्क नहीं हुआ। फिर कोशिश करें।
The pharmacy service is unavailable. Please try again.|फ़ार्मेसी सेवा उपलब्ध नहीं है। फिर कोशिश करें।
Last 7 days|पिछले 7 दिन
Last 30 days|पिछले 30 दिन
Last 365 days|पिछले 365 दिन
Recalled|रोके गए बैच
Confirm dispatch. Record supplier credit in Movements.|माल भेजने की पुष्टि करें। स्टॉक गतिविधियों में आपूर्तिकर्ता की जमा राशि दर्ज करें।
· Change dates in Sales overview. Outstanding shows current balances for invoices in range. Negative balances are refunds owed. Use Inventory movements to settle supplier returns.|तारीखें बिक्री सारांश में बदलें। बकाया में चुनी गई अवधि के बिलों का वर्तमान शेष है। ऋणात्मक शेष ग्राहक को देय है। आपूर्तिकर्ता वापसी का निपटान स्टॉक गतिविधियों में करें।
Direct purchase|सीधी खरीद
Return at cost|लागत पर वापसी
Order|आदेश
Payment|भुगतान
Invoice date|बिल की तारीख
Customer ID|ग्राहक आईडी
Entry|प्रविष्टि
Value INR|मूल्य ₹
Due INR|बकाया ₹
Amount INR|राशि ₹
Loss INR|हानि ₹
Taxable INR|कर योग्य राशि ₹
Closed UTC|बंद होने का समय UTC
Unclassified GST|अवर्गीकृत जीएसटी
Opening INR|प्रारंभिक राशि ₹
Invalid input.|दर्ज जानकारी जाँचें।
This record already exists.|यह रिकॉर्ड पहले से मौजूद है।
Record not found.|रिकॉर्ड नहीं मिला।
Database unavailable.|डेटाबेस उपलब्ध नहीं है।
Sign in with a valid staff account.|मान्य कर्मचारी खाते से लॉग इन करें।
Sign in to your patient account.|अपने रोगी खाते में लॉग इन करें।
Admin access required.|व्यवस्थापक की अनुमति आवश्यक है।
This action is disabled for your account.|आपके खाते में इस कार्य की अनुमति नहीं है।
`;
const labels = new Map(
  words
    .trim()
    .split("\n")
    .map((row) => row.split("|")),
);
export function ui(value) {
  if (!hindi || typeof value !== "string") return value;
  const clean = value.trim().replace(/\s+/g, " ");
  return labels.has(clean)
    ? value.replace(value.trim(), labels.get(clean))
    : value;
}
