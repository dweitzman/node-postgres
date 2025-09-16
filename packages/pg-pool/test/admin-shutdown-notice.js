'use strict'

const expect = require('expect.js')
const describe = require('mocha').describe
const it = require('mocha').it

const Pool = require('../')

describe('admin shutdown notice', () => {
  it('should expire and remove client when receiving 57P01 notice while idle', (done) => {
    const pool = new Pool()

    // First query to establish a connection
    pool.query('SELECT NOW()', (err) => {
      if (err) return done(err)

      expect(pool.totalCount).to.equal(1)

      pool.on('remove', () => {
        expect(pool.expiredCount).to.equal(0)
        expect(pool.totalCount).to.equal(0)
        done()
      })

      // Generate admin shutdown notice using SQL
      pool.query(`DO $$
        BEGIN
            RAISE NOTICE 'Please reconnect' USING ERRCODE = '57P01';
        END $$;`)
    })
  })

  it('should expire and remove client when receiving 57P01 notice during query', (done) => {
    const pool = new Pool()

    pool.on('remove', () => {
      expect(pool.expiredCount).to.equal(0)
      expect(pool.totalCount).to.equal(0)
      done()
    })

    // Generate admin shutdown notice using SQL
    pool.query(`DO $$
      BEGIN
          RAISE NOTICE 'Please reconnect' USING ERRCODE = '57P01';
      END $$;`)
  })

  it('should ignore notices with other codes', (done) => {
    const pool = new Pool()

    pool.query(`DO $$
      BEGIN
          RAISE NOTICE 'Please reconnect' USING ERRCODE = '42P01';
      END $$;`, (err) => {
      if (err) return done(err)

      // Wait and verify client was not removed
      setTimeout(() => {
        expect(pool.totalCount).to.equal(1)
        pool.end(done)
      }, 100)
    })
  })
})