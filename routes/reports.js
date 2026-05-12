const express = require('express');
const ExcelJS = require('exceljs');
const { faker } = require('@faker-js/faker');
const router = express.Router();

router.get('/download', async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Employee Performance');

    worksheet.columns = [
      { header: 'Employee Name', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Punctuality Score (%)', key: 'punctuality', width: 20 },
      { header: 'Average Delay (min)', key: 'delay', width: 20 },
      { header: 'Tasks Completed', key: 'tasks', width: 15 },
      { header: 'Meeting Participation (%)', key: 'participation', width: 25 },
      { header: 'Consistency Grade', key: 'grade', width: 20 }
    ];

    // Generate 20 fake employees
    for (let i = 0; i < 20; i++) {
      const punctuality = faker.number.int({ min: 70, max: 100 });
      let grade = 'Excellent';
      if (punctuality < 80) grade = 'Needs Improvement';
      else if (punctuality < 90) grade = 'Good';

      worksheet.addRow({
        name: faker.person.fullName(),
        email: faker.internet.email(),
        punctuality: punctuality + '%',
        delay: faker.number.int({ min: 0, max: 15 }),
        tasks: faker.number.int({ min: 5, max: 30 }),
        participation: faker.number.int({ min: 60, max: 100 }) + '%',
        grade: grade
      });
    }

    // Styling
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0066FF' }
    };
    worksheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=AIVA_Performance_Report.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

module.exports = router;
