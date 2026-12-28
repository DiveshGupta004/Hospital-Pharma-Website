import test from 'node:test'
import assert from 'node:assert/strict'
import Excel from 'exceljs'
import {summary} from '../src/pharmaPlus/monthly.js'
import {readBook,exportBook} from '../src/pharmaPlus/excel.js'
test('monthly INR estimate tracks GST, separate refund month and incomplete costs',()=>{
 const item={batch:'a',quantity:2,costMinor:5500,taxMinor:900}
 const data={sales:[{createdAt:'2026-03-04',currency:'INR',items:[item],totalMinor:18900,refunds:[{batch:'a',at:'2026-04-03',amountMinor:9450,quantity:1}]}],suppliers:[],'inventory/movements':[]}
 const result=()=>summary(data,'2026-03-01','2026-04-30','INR').months
 assert.deepEqual(result(),[['2026-03',7000],['2026-04',-9000]])
 item.costMinor=null
 assert.equal(result()[0][1],null)
})
test('Excel import accepts headings and rejects formulas',async()=>{
 const book=new Excel.Workbook()
 const sheet=book.addWorksheet('Medicines')
 sheet.addRows([['Name','Strength','Form','Manufacturer','Category','Price'],['Demo','5 mg','Tablet','Example','General',12.75]])
 const file={name:'data.xlsx',size:3200,arrayBuffer:()=>book.xlsx.writeBuffer()}
 assert.equal(await readBook(file),'Demo\t5 mg\tTablet\tExample\tGeneral\t12.75')
 sheet.getCell('F2').value={formula:'1+1'}
 await assert.rejects(readBook(file),/plain text/)
})
test('Excel download has numeric rupee cells',async t=>{
 let href
 globalThis.document={createElement:()=>({click(){href=this.href}})}
 t.after(()=>{delete globalThis.document;URL.revokeObjectURL(href)})
 t.mock.timers.enable({apis:['setTimeout']})
 await exportBook({Revenue:[['Period','INR'],['2026-03',189]]})
 const book=new Excel.Workbook()
 await book.xlsx.load(await (await fetch(href)).arrayBuffer())
 assert.equal(book.worksheets[0].getCell('B2').value,189)
})
